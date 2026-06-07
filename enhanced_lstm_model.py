import pandas as pd
import numpy as np
import re
import pickle
import os
import time
from nltk.corpus import stopwords
import nltk
from tensorflow.keras.preprocessing.text import Tokenizer
from tensorflow.keras.preprocessing.sequence import pad_sequences
from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import Dense, Embedding, LSTM, SpatialDropout1D, Bidirectional, BatchNormalization, Dropout, GlobalMaxPooling1D
from tensorflow.keras.callbacks import EarlyStopping, ModelCheckpoint, ReduceLROnPlateau
from tensorflow.keras.optimizers import Adam
from sklearn.model_selection import train_test_split
from sklearn.utils import class_weight

# Download stopwords if not already downloaded
try:
    nltk.data.find('corpora/stopwords')
except LookupError:
    nltk.download('stopwords')

# Enhanced text preprocessing function with better handling of negation and sentiment words
def preprocess_text(text):
    # Convert to lowercase
    text = text.lower()
    
    # Remove HTML tags
    text = re.sub(r'<.*?>', ' ', text)
    
    # EXPERIMENT: Keep contractions to preserve semantic differences
    # Testing if "don't want" vs "don't like" maintains different meanings
    # for better negation handling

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
    
    # Remove special characters but preserve underscores (important for our tagged words)
    text = re.sub(r'[^\w\s_]', ' ', text)
    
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

def main():
    start_time = time.time()
    print("Starting enhanced sentiment analysis model training...")
    
    print("Reading data...")
    # Load the dataset
    data = pd.read_csv("IMDB Dataset.csv")
    
    print(f"Dataset loaded with {len(data)} reviews")
    print(f"Sentiment distribution: \n{data['sentiment'].value_counts()}")
    
    print("Preprocessing data...")
    # Encode sentiment labelsaloaloHUẨN BỊ DỮ LIỆU (Data Preparation)
    data.replace({"sentiment": {"positive": 1, "negative": 0}}, inplace=True)
    
    # Remove duplicates
    duplicates = data.duplicated().sum()
    print(f"Number of duplicates: {duplicates}")
    if duplicates > 0:
        data.drop_duplicates(inplace=True)
        print(f"Removed {duplicates} duplicates. New dataset size: {len(data)}")
    
    # Preprocess reviews
    print("Preprocessing reviews...")
    data['processed_review'] = data['review'].apply(preprocess_text)
    
    # Save a sample of preprocessed reviews for inspection
    sample = data.sample(10)
    with open('preprocessed_samples.txt', 'w', encoding='utf-8') as f:
        for _, row in sample.iterrows():
            f.write(f"Original: {row['review'][:200]}...\n")
            f.write(f"Processed: {row['processed_review']}\n")
            f.write(f"Sentiment: {row['sentiment']}\n")
            f.write("-" * 80 + "\n")
    
    print("Preparing data for the model...")
    # Split the data into training and testing sets
    X = data['processed_review']
    y = data['sentiment']
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    
    print(f"Training set size: {len(X_train)}")
    print(f"Testing set size: {len(X_test)}")
    
    # Calculate class weights to handle imbalance if any
    class_weights = class_weight.compute_class_weight(
        class_weight='balanced',
        classes=np.unique(y_train),
        y=y_train
    )
    class_weight_dict = {i: weight for i, weight in enumerate(class_weights)}
    print(f"Class weights: {class_weight_dict}")
    
    # Tokenize the text - using a larger vocabulary
    print("Tokenizing text...")
    max_features = 50000  # Increased vocabulary size
    tokenizer = Tokenizer(num_words=max_features, split=' ', oov_token='<OOV>')
    tokenizer.fit_on_texts(X_train)
    
    # Get vocabulary size
    vocab_size = min(len(tokenizer.word_index) + 1, max_features)
    print(f"Vocabulary size: {vocab_size}")
    
    # Convert text to sequences
    X_train_seq = tokenizer.texts_to_sequences(X_train)
    X_test_seq = tokenizer.texts_to_sequences(X_test)
    
    # Pad sequences to ensure uniform length
    max_len = 200  # Sequence length
    X_train_pad = pad_sequences(X_train_seq, maxlen=max_len, padding='post', truncating='post')
    X_test_pad = pad_sequences(X_test_seq, maxlen=max_len, padding='post', truncating='post')
    
    print("Building the model...")
    # Build an enhanced LSTM model while keeping the basic structure
    model = Sequential()
    
    # Optimized embedding layer (10 years experience)
    model.add(Embedding(vocab_size, 128, input_length=max_len))  # 128 is optimal for IMDB
    model.add(SpatialDropout1D(0.2))

    # 2-layer Bidirectional LSTM (proven architecture for negation handling)
    model.add(Bidirectional(LSTM(128, dropout=0.3, recurrent_dropout=0.3, return_sequences=True)))
    model.add(Bidirectional(LSTM(64, dropout=0.3, recurrent_dropout=0.3)))  # Pyramid structure

    # Simplified classification head (avoid overfitting)
    model.add(Dense(32, activation='relu'))  # Smaller dense layer
    model.add(Dropout(0.5))
    model.add(Dense(1, activation='sigmoid'))
    
    # Compile the model with optimized learning rate
    optimizer = Adam(learning_rate=0.001)  # Slightly higher learning rate for better convergence
    model.compile(loss='binary_crossentropy', optimizer=optimizer, metrics=['accuracy'])
    
    # Print model summary
    model.summary()
    
    print("Training the model...")
    # Set up callbacks for early stopping, model checkpointing, and learning rate reduction
    early_stopping = EarlyStopping(
        monitor='val_accuracy',  # FIXED: Same metric as ModelCheckpoint
        patience=5,
        mode='max',  # FIXED: Maximize accuracy
        restore_best_weights=True,
        verbose=1
    )
    
    model_checkpoint = ModelCheckpoint(
        'best_model.h5',
        monitor='val_accuracy',
        save_best_only=True,
        mode='max',
        verbose=1
    )
    
    reduce_lr = ReduceLROnPlateau(
        monitor='val_loss',
        factor=0.5,
        patience=2,
        min_lr=0.0001,
        verbose=1
    )
    
    # Train the model with 8 epochs for better convergence
    batch_size = 32  # Optimal batch size for IMDB
    epochs = 8  # Increased for better performance
    
    history = model.fit(
        X_train_pad, y_train,
        batch_size=batch_size,
        epochs=epochs,
        validation_data=(X_test_pad, y_test),
        callbacks=[early_stopping, model_checkpoint, reduce_lr],
        class_weight=class_weight_dict,
        verbose=1
    )
    
    # Evaluate the model
    print("Evaluating the model...")
    score, acc = model.evaluate(X_test_pad, y_test, batch_size=batch_size)
    print(f"Test accuracy: {acc:.4f}")
    
    print("Testing the model on specific examples...")
    # Test the model on specific examples
    test_sentences = [
        "This is the best experience I've ever had.",
        "This product is amazing, I love it!",
        "The movie was excellent, I enjoyed every minute.",
        "Great service and friendly staff.",
        "I would definitely recommend this to everyone.",
        "I don't like this product at all.",
        "The quality is terrible, would not recommend.",
        "I hate how this works, it's frustrating.",
        "This was a complete waste of money.",
        "The worst service I've ever experienced.",
        "This is not bad actually.",
        "I don't like it because it hits me.",
        "This is not as good as I expected.",
        "The movie wasn't bad, but it wasn't great either.",
        "I wouldn't recommend this to anyone."
    ]
    
    for text in test_sentences:
        # Preprocess text
        processed_text = preprocess_text(text)
        print(f"Original: {text}")
        print(f"Processed: {processed_text}")
        
        # Tokenize and pad
        tokenized_input = tokenizer.texts_to_sequences([processed_text])
        padded_input = pad_sequences(tokenized_input, maxlen=max_len, padding='post', truncating='post')
        
        # Predict
        prediction = model.predict(padded_input, verbose=0)[0][0]
        sentiment = 'Positive' if prediction > 0.5 else 'Negative'
        confidence = float(prediction) if sentiment == 'Positive' else 1 - float(prediction)
        
        # Just show prediction without hardcoded evaluation
        print(f"Sentiment: {sentiment}, Confidence: {confidence:.2f}")
        print("-" * 50)
    
    print("Saving the model and tokenizer...")
    # Create models directory if it doesn't exist
    if not os.path.exists('models'):
        os.makedirs('models')
    
    # Save the model and tokenizer
    with open('models/tokenizer.pkl', 'wb') as handle:
        pickle.dump(tokenizer, handle, protocol=pickle.HIGHEST_PROTOCOL)
    
    # Also save to root directory for compatibility
    with open('tokenizer.pkl', 'wb') as handle:
        pickle.dump(tokenizer, handle, protocol=pickle.HIGHEST_PROTOCOL)
    
    # Save the model
    model.save('best_model.h5')
    model.save('models/sentiment_model.h5')
    
    # Calculate and print training time
    end_time = time.time()
    training_time = end_time - start_time
    hours, remainder = divmod(training_time, 3600)
    minutes, seconds = divmod(remainder, 60)
    print(f"Total training time: {int(hours)}h {int(minutes)}m {int(seconds)}s")
    
    print("Done! Model and tokenizer have been saved.")

if __name__ == "__main__":
    main()
