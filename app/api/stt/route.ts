import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const audioFile = formData.get("file") as Blob;

    if (!audioFile) {
      return NextResponse.json({ error: "No audio file provided" }, { status: 400 });
    }

    // Prepare the payload for OpenAI Whisper
    const openAiData = new FormData();
    openAiData.append("file", audioFile, "recording.wav");
    openAiData.append("model", "whisper-1"); // Use OpenAI's standard model

    // Secure server-side call to OpenAI endpoint
    const response = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: openAiData,
    });

    if (!response.ok) {
      throw new Error(`OpenAI API Error: ${response.statusText}`);
    }

    const data = await response.json();

    // OpenAI returns { text: "your transcribed text here" }
    return NextResponse.json({ text: data.text });

  } catch (error) {
    console.error("STT Error:", error);
    return NextResponse.json({ error: "Transcription failed" }, { status: 500 });
  }
}
