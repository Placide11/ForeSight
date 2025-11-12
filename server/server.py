import os
from flask import Flask, request, jsonify, send_from_directory
from PIL import Image
import numpy as np
import io

try:
    from tensorflow.lite.python.interpreter import Interpreter
except Exception:
    from tflite_runtime.interpreter import Interpreter

BASE_DIR = os.path.dirname(__file__)
MODEL_DIR = os.path.join(BASE_DIR, 'model')
MODEL_FILE = os.path.join(MODEL_DIR, 'model.tflite')
LABELS_FILE = os.path.join(MODEL_DIR, 'labels.txt')

with open(LABELS_FILE, 'r', encoding='utf-8') as f:
    LABELS = [l.strip() for l in f.readlines() if l.strip()]

interpreter = Interpreter(model_path=MODEL_FILE)
interpreter.allocate_tensors()
input_details = interpreter.get_input_details()[0]
output_details = interpreter.get_output_details()[0]

app = Flask(__name__, static_folder='../dashboard', static_url_path='/')

@app.route('/')
def index(): return send_from_directory('../dashboard', 'index.html')

@app.route('/styles.css')
def styles(): return send_from_directory('../dashboard', 'styles.css')

@app.route('/app.js')
def appjs(): return send_from_directory('../dashboard', 'app.js')

def preprocess_image_pil(img: Image.Image, input_shape):
    _, h, w, _ = input_shape
    img = img.convert('RGB').resize((w, h))
    arr = np.asarray(img).astype('float32') / 255.0
    return np.expand_dims(arr, axis=0)

@app.route('/predict', methods=['POST'])
def predict():
    if 'image' not in request.files:
        return jsonify(error='Image missing'), 400
    f = request.files['image']
    img = Image.open(io.BytesIO(f.read()))
    inp = preprocess_image_pil(img, input_details['shape'])
    if input_details['dtype'] == np.uint8:
        inp = (inp * 255).astype(np.uint8)
    interpreter.set_tensor(input_details['index'], inp)
    interpreter.invoke()
    out = interpreter.get_tensor(output_details['index'])
    probs = np.squeeze(out)
    q = output_details.get('quantization', (0.0, 0))
    if q and q[0] != 0:
        scale, zero_point = q
        probs = scale * (probs.astype(np.float32) - zero_point)
    preds = [{'label': LABELS[i] if i < len(LABELS) else str(i),
              'confidence': float(p)} for i, p in enumerate(probs.tolist())]
    preds = sorted(preds, key=lambda x: x['confidence'], reverse=True)
    return jsonify(predictions=preds), 200

if __name__ == '__main__':
    app.run(debug=True, port=5000)
