from flask import Flask, render_template, Response, jsonify, request
from ultralytics import YOLO
import cv2
import numpy as np
import logging
import os
import base64

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'dev-secret-key-change-in-production')
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max request size

# Global variables
model = None
detection_stats = {
    'total_detections': 0,
    'emotions_detected': {},
    'is_active': False
}

# Emotion colors for visualization (in RGB format for web)
EMOTION_COLORS = {
    'happy': '#10b981',      # Green
    'sad': '#3b82f6',        # Blue
    'angry': '#ef4444',      # Red
    'neutral': '#6b7280',    # Gray
    'surprise': '#f59e0b',   # Yellow
    'fear': '#8b5cf6',       # Purple
    'disgust': '#ec4899'     # Pink
}

def load_model():
    """Load the YOLO model"""
    global model
    try:
        model_path = 'best.onnx'
        if not os.path.exists(model_path):
            logger.error(f"Model file not found: {model_path}")
            return False

        logger.info("Loading YOLO model...")
        model = YOLO(model_path)
        logger.info("Model loaded successfully!")
        return True
    except Exception as e:
        logger.error(f"Error loading model: {str(e)}")
        return False

def process_frame(frame_data):
    """Process a single frame and return detection results"""
    global detection_stats

    try:
        # Decode base64 image
        img_bytes = base64.b64decode(frame_data.split(',')[1])
        nparr = np.frombuffer(img_bytes, np.uint8)
        frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        if frame is None:
            return None

        # Convert to grayscale for emotion detection
        gray_image = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        gray_image_3d = cv2.merge([gray_image, gray_image, gray_image])

        # Perform inference
        results = model(gray_image_3d, conf=0.5, verbose=False)
        result = results[0]

        detections = []

        # Process detections
        if result.boxes is not None and len(result.boxes) > 0:
            detection_stats['is_active'] = True

            for box in result.boxes:
                # Get box coordinates
                x1, y1, x2, y2 = map(int, box.xyxy[0])
                confidence = float(box.conf[0])
                class_id = int(box.cls[0])

                # Get emotion label
                emotion = result.names[class_id] if hasattr(result, 'names') else f"Class {class_id}"

                # Update statistics
                detection_stats['total_detections'] += 1
                if emotion not in detection_stats['emotions_detected']:
                    detection_stats['emotions_detected'][emotion] = 0
                detection_stats['emotions_detected'][emotion] += 1

                # Get color for this emotion
                color = EMOTION_COLORS.get(emotion.lower(), '#ffffff')

                # Add detection to list
                detections.append({
                    'x1': x1,
                    'y1': y1,
                    'x2': x2,
                    'y2': y2,
                    'emotion': emotion,
                    'confidence': round(confidence, 2),
                    'color': color
                })

        return detections

    except Exception as e:
        logger.error(f"Error processing frame: {str(e)}")
        return None

@app.route('/')
def index():
    """Render the main page"""
    return render_template('index.html')

@app.route('/api/process_frame', methods=['POST'])
def process_frame_endpoint():
    """Process uploaded frame and return detections"""
    try:
        data = request.get_json()

        if not data or 'frame' not in data:
            return jsonify({'error': 'No frame data provided'}), 400

        detections = process_frame(data['frame'])

        if detections is None:
            return jsonify({'error': 'Failed to process frame'}), 500

        return jsonify({
            'detections': detections,
            'success': True
        })

    except Exception as e:
        logger.error(f"Error in process_frame_endpoint: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/stats')
def get_stats():
    """Get detection statistics"""
    return jsonify(detection_stats)

@app.route('/api/reset_stats')
def reset_stats():
    """Reset detection statistics"""
    global detection_stats
    detection_stats = {
        'total_detections': 0,
        'emotions_detected': {},
        'is_active': detection_stats.get('is_active', False)
    }
    return jsonify({'status': 'success', 'message': 'Statistics reset'})

@app.route('/health')
def health():
    """Health check endpoint for Render"""
    return jsonify({
        'status': 'healthy',
        'model_loaded': model is not None
    })

@app.errorhandler(404)
def not_found(error):
    return jsonify({'error': 'Not found'}), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({'error': 'Internal server error'}), 500

if __name__ == '__main__':
    # Load model on startup
    if not load_model():
        logger.error("Failed to load model. Exiting...")
        exit(1)

    # Get port from environment variable (for Render deployment)
    port = int(os.environ.get('PORT', 5000))

    # Run the app
    logger.info(f"Starting Flask app on port {port}...")
    app.run(
        host='0.0.0.0',
        port=port,
        debug=os.environ.get('FLASK_ENV') == 'development',
        threaded=True
    )
