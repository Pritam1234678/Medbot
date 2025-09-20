import os
from fastapi import FastAPI, UploadFile, Form
from fastapi.responses import JSONResponse, FileResponse
from transformers import AutoModelForCausalLM, AutoTokenizer, pipeline
import google.generativeai as genai
import speech_recognition as sr
from gtts import gTTS
from pydub import AudioSegment
import uuid

# ---------------- CONFIG ----------------
MODEL_DIR = "./fine_tuned_medical_chatbot"
LANGUAGES = {"en": "english", "hi": "hindi", "mr": "marathi", "bn": "bengali"}

# Load Hugging Face model
print("🔄 Loading fine-tuned model...")
model = AutoModelForCausalLM.from_pretrained(MODEL_DIR)
tokenizer = AutoTokenizer.from_pretrained(MODEL_DIR)
chatbot = pipeline("text-generation", model=model, tokenizer=tokenizer, device=-1)

# Configure Gemini (set API key in ENV)
if "GEMINI_API_KEY" in os.environ:
    genai.configure(api_key=os.environ["GEMINI_API_KEY"])
    gemini_model = genai.GenerativeModel("gemini-pro")
else:
    gemini_model = None

app = FastAPI(title="Medical Chatbot API")


# ---------------- HELPERS ----------------
def generate_response(prompt: str, use_gemini: bool = False) -> str:
    """Generate a chatbot response (local model or Gemini)."""
    if use_gemini and gemini_model:
        response = gemini_model.generate_content(prompt)
        return response.text
    else:
        response = chatbot(
            prompt,
            max_length=200,
            do_sample=True,
            top_p=0.9,
            temperature=0.7,
            pad_token_id=tokenizer.eos_token_id,
        )
        return response[0]["generated_text"]


def text_to_speech(text: str, lang: str = "en") -> str:
    """Convert text to speech and save as mp3."""
    if lang not in LANGUAGES:
        lang = "en"
    tts = gTTS(text=text, lang=lang)
    filename = f"response_{uuid.uuid4().hex}.mp3"
    tts.save(filename)
    return filename


def speech_to_text(audio_file: UploadFile, lang: str = "en") -> str:
    """Convert speech (wav/mp3) to text."""
    recognizer = sr.Recognizer()
    with sr.AudioFile(audio_file.file) as source:
        audio = recognizer.record(source)
        return recognizer.recognize_google(audio, language=lang)


# ---------------- ROUTES ----------------
@app.get("/")
def root():
    return {"message": "Medical Chatbot API is running 🚑"}


@app.post("/chat/")
async def chat(
    message: str = Form(...),
    lang: str = Form("en"),
    use_gemini: bool = Form(False),
    voice_output: bool = Form(False),
):
    """Chat with the bot (text input)."""
    formatted_input = f"Patient: {message}\nDoctor:"
    reply = generate_response(formatted_input, use_gemini=use_gemini)

    # Clean reply
    if "Doctor:" in reply:
        reply = reply.split("Doctor:")[-1].strip()

    if voice_output:
        filename = text_to_speech(reply, lang)
        return FileResponse(filename, media_type="audio/mpeg", filename="reply.mp3")

    return JSONResponse({"reply": reply})


@app.post("/voice-chat/")
async def voice_chat(
    audio: UploadFile,
    lang: str = Form("en"),
    use_gemini: bool = Form(False),
    voice_output: bool = Form(True),
):
    """Chat with the bot (voice input)."""
    try:
        # Convert speech → text
        user_text = speech_to_text(audio, lang)
    except Exception as e:
        return JSONResponse({"error": f"Speech recognition failed: {str(e)}"})

    formatted_input = f"Patient: {user_text}\nDoctor:"
    reply = generate_response(formatted_input, use_gemini=use_gemini)

    if "Doctor:" in reply:
        reply = reply.split("Doctor:")[-1].strip()

    if voice_output:
        filename = text_to_speech(reply, lang)
        return FileResponse(filename, media_type="audio/mpeg", filename="reply.mp3")

    return JSONResponse({"input_text": user_text, "reply": reply})
