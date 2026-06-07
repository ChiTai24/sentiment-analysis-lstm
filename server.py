from flask import Flask, request, jsonify, render_template, send_from_directory
from flask_cors import CORS
import pickle
import re
import os
import numpy as np
import tensorflow as tf
from tensorflow.keras.models import load_model
from tensorflow.keras.preprocessing.sequence import pad_sequences
from nltk.corpus import stopwords
import nltk
from googletrans import Translator

# Download stopwords if not already downloaded
try:
    nltk.data.find('corpora/stopwords')
except LookupError:
    nltk.download('stopwords')

app = Flask(__name__)
CORS(app)  # Enable CORS for all routes

# Initialize translator
translator = Translator()

# Define global variables for positive and negative phrases
positive_phrases = {}
negative_phrases = {}

# Load the model and tokenizer
try:
    # First try to load the best_model.h5 from the root directory
    if os.path.exists('best_model.h5'):
        model_path = 'best_model.h5'
        tokenizer_path = 'tokenizer.pkl'
        print(f"Using best_model.h5 from root directory")

        # Load tokenizer
        with open(tokenizer_path, 'rb') as handle:
            tokenizer = pickle.load(handle)

        # Load model
        model = load_model(model_path)
    # Then try models directory
    elif os.path.exists('models/sentiment_model.h5'):
        model_path = 'models/sentiment_model.h5'
        tokenizer_path = 'models/tokenizer.pkl'
        print(f"Using sentiment_model.h5 from models directory")

        # Load tokenizer
        with open(tokenizer_path, 'rb') as handle:
            tokenizer = pickle.load(handle)

        # Load model
        model = load_model(model_path)
    # Finally fall back to the original model.pkl
    else:
        model_path = 'model.pkl'
        tokenizer_path = 'tokenizer.pkl'
        print(f"Using model.pkl from root directory")

        # Load tokenizer
        with open(tokenizer_path, 'rb') as handle:
            tokenizer = pickle.load(handle)

        # Load model
        with open(model_path, 'rb') as handle:
            model = pickle.load(handle)

    model_loaded = True
    print(f"Model {model_path} and tokenizer loaded successfully!")
except Exception as e:
    model_loaded = False
    print(f"Error loading model: {e}")

# Enhanced text preprocessing function with better handling of negation and sentiment words
def preprocess_text(text):
    global positive_phrases, negative_phrases

    # Convert to lowercase
    text = text.lower()

    # Remove HTML tags
    text = re.sub(r'<.*?>', ' ', text)

    # EXPERIMENT: Keep contractions to preserve semantic differences
    # contractions = {
    #     "don't": "do not",
    #     "doesn't": "does not",
    #     "didn't": "did not",
    #     "won't": "will not",
    #     "can't": "cannot",
    #     "isn't": "is not",
    #     "aren't": "are not",
    #     "wasn't": "was not",
    #     "weren't": "were not",
    #     "haven't": "have not",
    #     "hasn't": "has not",
    #     "hadn't": "had not",
    #     "wouldn't": "would not",
    #     "shouldn't": "should not",
    #     "couldn't": "could not",
    #     "i'm": "i am",
    #     "you're": "you are",
    #     "he's": "he is",
    #     "she's": "she is",
    #     "it's": "it is",
    #     "we're": "we are",
    #     "they're": "they are",
    #     "i've": "i have",
    #     "you've": "you have",
    #     "we've": "we have",
    #     "they've": "they have"
    # }
    #
    # for contraction, expansion in contractions.items():
    #     text = text.replace(contraction, expansion)

    # Removed all preprocessing rules - let model learn naturally from data

    # Remove special characters but preserve apostrophes for contractions
    text = re.sub(r"[^\w\s'_]", ' ', text)

    # Remove URLs
    text = re.sub(r'http\S+|www.\S+', '', text)

    # Remove extra whitespace
    text = re.sub(r'\s+', ' ', text).strip()

    # Remove stopwords but keep negation words AND contractions (essential for grammar)
    stop_words = set(stopwords.words('english'))
    negation_words = {
        'not', 'no', 'nor', 'never', 'nothing', 'nowhere', 'hardly', 'barely', 'scarcely', 'good', 'very'
        # Add contractions to preserve them
        "don't", "doesn't", "didn't", "won't", "can't", "isn't", "aren't",
        "wasn't", "weren't", "haven't", "hasn't", "hadn't", "wouldn't",
        "shouldn't", "couldn't"
    }
    filtered_stop_words = stop_words - negation_words
    text = ' '.join([word for word in text.split() if word not in filtered_stop_words])

    return text

# Serve static files
@app.route('/static/<path:path>')
def serve_static(path):
    return send_from_directory('static', path)

# Main page
@app.route('/')
def index():
    return render_template('pro.html')

# API endpoint for sentiment analysis
@app.route('/analyze', methods=['POST'])
def analyze_sentiment():
    if not model_loaded:
        return jsonify({
            'error': 'Model not loaded. Please train the model first.'
        }), 500

    # Get text from request
    data = request.get_json()
    if not data or 'text' not in data:
        return jsonify({
            'error': 'No text provided'
        }), 400

    text = data['text']

    # Log original text
    print(f"\n🔍 ANALYZING SENTIMENT:")
    print(f"Original text: '{text}'")

    # Preprocess text
    processed_text = preprocess_text(text)
    print(f"Processed text: '{processed_text}'")

    # Tokenize and pad
    tokenized_input = tokenizer.texts_to_sequences([processed_text])

    # Log tokenization info
    tokens = tokenized_input[0]
    print(f"Tokenized sequence: {tokens[:10]}..." if len(tokens) > 10 else f"Tokenized sequence: {tokens}")
    print(f"Sequence length: {len(tokens)}")

    # Use fixed max_len value
    max_len = 200  # This should match the value used during training

    padded_input = pad_sequences(tokenized_input, maxlen=max_len, padding='post', truncating='post')

    # Predict with standard model
    prediction = float(model.predict(padded_input, verbose=0)[0][0])

    sentiment = 'positive' if prediction > 0.5 else 'negative'
    confidence = prediction if sentiment == 'positive' else 1 - prediction

    # Log results
    print(f"Raw prediction score: {prediction:.4f}")
    print(f"Final sentiment: {sentiment.upper()} (confidence: {confidence*100:.2f}%)")
    print(f"=" * 50)

    # Return result
    return jsonify({
        'text': text,
        'processed_text': processed_text,
        'sentiment': sentiment,
        'confidence': float(confidence),
        'raw_score': float(prediction),
        'model_type': 'standard'
    })

@app.route('/translate', methods=['POST'])
def translate_text():
    # Get text from request
    data = request.get_json()
    if not data or 'text' not in data:
        return jsonify({
            'error': 'No text provided'
        }), 400

    text = data['text']
    source_lang = data.get('source_lang', 'vi')  # Default source language is Vietnamese
    target_lang = data.get('target_lang', 'en')  # Default target language is English

    try:
        # Translate the text
        translation = translator.translate(text, src=source_lang, dest=target_lang)

        return jsonify({
            'original_text': text,
            'translated_text': translation.text,
            'source_language': source_lang,
            'target_language': target_lang
        })
    except Exception as e:
        return jsonify({
            'error': f'Translation error: {str(e)}'
        }), 500

@app.route('/api/status', methods=['GET'])
def status():
    return jsonify({
        'status': 'ok',
        'model_loaded': model_loaded,
        'model_type': 'standard'
    })

if __name__ == '__main__':
    app.run(debug=True, port=5000)
