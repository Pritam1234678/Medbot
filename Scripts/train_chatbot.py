import os
import pandas as pd
from datasets import Dataset
from transformers import (
    AutoModelForCausalLM,
    AutoTokenizer,
    Trainer,
    TrainingArguments,
)

# Load dataset (CSV in same directory)
df = pd.read_csv("ai-medical-chatbot.csv")
df.drop_duplicates(inplace=True)
df.dropna(inplace=True)

# Prepare Q&A format
def prepared_conversation(row):
    return {
        "patient_question": "## Patient: " + row["Description"].strip(),
        "doctor_answer": "## Doctor: " + row["Doctor"].strip(),
    }

conversations = df.apply(prepared_conversation, axis=1)
dataset = Dataset.from_list(conversations.tolist())

# Train / Eval Split
fraction = 0.8
train_size = int(fraction * len(dataset))
train_dataset = dataset.shuffle(seed=42).select(range(train_size))
eval_dataset = dataset.shuffle(seed=42).select(range(train_size, len(dataset)))

print(f"Train size: {len(train_dataset)}, Eval size: {len(eval_dataset)}")

# Load Base Model
base_model_id = "microsoft/DialoGPT-medium"
tokenizer = AutoTokenizer.from_pretrained(base_model_id)
model = AutoModelForCausalLM.from_pretrained(base_model_id)
tokenizer.pad_token = tokenizer.eos_token

# Tokenization function
def tokenize_function(batch):
    texts = [
        q + "\n" + a
        for q, a in zip(batch["patient_question"], batch["doctor_answer"])
    ]
    tokenized = tokenizer(texts, truncation=True, padding="max_length", max_length=512)
    tokenized["labels"] = tokenized["input_ids"].copy()
    return tokenized

tokenized_train = train_dataset.map(tokenize_function, batched=True)
tokenized_eval = eval_dataset.map(tokenize_function, batched=True)
tokenized_train.set_format("torch")
tokenized_eval.set_format("torch")

# Training Arguments
output_dir = "./fine_tuned_medical_chatbot"
training_args = TrainingArguments(
    output_dir=output_dir,
    max_steps=300,
    per_device_train_batch_size=1,
    gradient_accumulation_steps=1,
    learning_rate=5e-5,
    weight_decay=0.01,
    fp16=False,  # Set True if you have GPU with mixed precision support
    logging_steps=10,
    save_strategy="steps",
    save_steps=100,
    save_total_limit=2,
    report_to="none",
)

trainer = Trainer(
    model=model,
    args=training_args,
    train_dataset=tokenized_train,
)

print("🚀 Starting training...")
trainer.train()
print("✅ Training complete.")

# Save model + tokenizer
trainer.save_model(output_dir)
tokenizer.save_pretrained(output_dir)
print(f"✅ Model saved at: {output_dir}")
