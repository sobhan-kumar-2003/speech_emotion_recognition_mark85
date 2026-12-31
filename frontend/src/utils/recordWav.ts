/** Simple browser microphone recorder that outputs a WAV File. */

function encodeWav(samples: Float32Array, sampleRate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  const writeText = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  };

  // Standard 44-byte WAV header (mono, 16-bit PCM)
  writeText(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeText(8, "WAVE");
  writeText(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeText(36, "data");
  view.setUint32(40, samples.length * 2, true);

  // Convert float samples (-1..1) to 16-bit integers
  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: "audio/wav" });
}

export interface MicRecorder {
  stop: () => Promise<File>;
}

export async function startMicRecording(): Promise<MicRecorder> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const recorder = new MediaRecorder(stream);
  const chunks: BlobPart[] = [];

  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) chunks.push(event.data);
  };
  recorder.start();

  return {
    stop: () =>
      new Promise<File>((resolve, reject) => {
        recorder.onstop = async () => {
          // Turn off the browser microphone indicator
          stream.getTracks().forEach((track) => track.stop());
          const audioCtx = new AudioContext();
          try {
            const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
            const decoded = await audioCtx.decodeAudioData(await blob.arrayBuffer());
            const samples = decoded.getChannelData(0);
            const wavBlob = encodeWav(samples, decoded.sampleRate);
            const name = `mic-${new Date().toISOString().slice(11, 19).replace(/:/g, "-")}.wav`;
            resolve(new File([wavBlob], name, { type: "audio/wav" }));
          } catch (err) {
            reject(err);
          } finally {
            await audioCtx.close();
          }
        };
        recorder.stop();
      }),
  };
}
