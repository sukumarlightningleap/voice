import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { text, voice_id } = await request.json();

    if (!text || !voice_id) {
      return NextResponse.json({ error: "Missing text or voice ID" }, { status: 400 });
    }

    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice_id}`, {
      method: "POST",
      headers: {
        "xi-api-key": process.env.ELEVENLABS_API_KEY as string,
        "Content-Type": "application/json",
        "Accept": "audio/mpeg",
      },
      body: JSON.stringify({
        text: text,
        model_id: "eleven_multilingual_v2",
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75,
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`ElevenLabs API Error: ${response.statusText}`);
    }

    // We receive raw audio bytes from ElevenLabs
    const audioBuffer = await response.arrayBuffer();

    // We send those bytes directly back to the browser as an MP3 stream
    return new NextResponse(audioBuffer, {
      headers: {
        "Content-Type": "audio/mpeg",
        "Content-Length": audioBuffer.byteLength.toString(),
      },
    });

  } catch (error) {
    console.error("TTS Error:", error);
    return NextResponse.json({ error: "Speech synthesis failed" }, { status: 500 });
  }
}
