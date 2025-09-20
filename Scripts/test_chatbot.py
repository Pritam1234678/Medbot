from transformers import AutoModelForCausalLM, AutoTokenizer, pipeline

# Load trained model
model_dir = "./fine_tuned_medical_chatbot"
model = AutoModelForCausalLM.from_pretrained(model_dir)
tokenizer = AutoTokenizer.from_pretrained(model_dir)

# Chatbot pipeline
chatbot = pipeline(
    "text-generation",
    model=model,
    tokenizer=tokenizer,
    device=-1  # -1 for CPU, 0 for GPU
)

# Example test prompt
prompt = "Patient: What are the symptoms of Lymphocytic Choriomeningitis (LCM)?\nDoctor:"
response = chatbot(
    prompt,
    max_length=200,
    do_sample=True,
    top_p=0.9,
    temperature=0.8,
    pad_token_id=tokenizer.eos_token_id
)

print("🩺 Chatbot:", response[0]["generated_text"])
