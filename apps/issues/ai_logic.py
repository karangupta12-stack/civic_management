import os
os.environ['TF_ENABLE_ONEDNN_OPTS'] = '0'

import tensorflow as tf
from PIL import Image
import numpy as np

model = tf.keras.applications.MobileNetV2(weights='imagenet')

def classify_issues_image(image_path):
    try:
        img = Image.open(image_path)

        # ✅ Convert to RGB — fixes WebP (RGBA/P mode) compatibility
        img = img.convert('RGB')

        img = img.resize((224, 224))

        img_array = tf.keras.preprocessing.image.img_to_array(img)
        img_array = np.expand_dims(img_array, axis=0)
        img_array = tf.keras.applications.mobilenet_v2.preprocess_input(img_array)

        predictions = model.predict(img_array, verbose=0)  # verbose=0 silences progress bar
        decoded = tf.keras.applications.mobilenet_v2.decode_predictions(predictions, top=1)[0][0]

        label = decoded[1].replace('_', ' ').title()
        confidence = round(float(decoded[2]) * 100, 2)

        return label, confidence

    except Exception as e:
        print(f"Error classifying image: {e}")
        return "Unknown", 0.0