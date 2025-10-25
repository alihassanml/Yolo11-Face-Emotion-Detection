from flask import Flask, render_template, Response, jsonify
from ultralytics import YOLO
import cv2
import numpy as np
import logging
from threading import Lock
import os

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'dev-secret-key-change-in-production')

# Global variables
model = None
camera = None
camera_lock = Lock()
detection_stats = {
    'total_detections': 0,
    'emotions_detected': {},
    'is_active': False
}

# Emotion colors for visualization (in BGR format for OpenCV)
EMOTION_COLORS = {
    'happy': (0, 255, 0),      # Green
    'sad': (255, 0, 0),        # Blue
    'angry': (0, 0, 255),      # Red
    'neutral': (255, 255, 0),  # Cyan
    'surprise': (0, 255, 255)  # Yellow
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

def get_camera():
    """Get or initialize camera"""
    global camera
    with camera_lock:
        if camera is None or not camera.isOpened():
            logger.info("Initializing camera...")
            camera = cv2.VideoCapture(0)

            # Set camera properties for better performance
            camera.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
            camera.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
            camera.set(cv2.CAP_PROP_FPS, 30)

            if not camera.isOpened():
                logger.error("Failed to open camera")
                return None
            logger.info("Camera initialized successfully!")
        return camera

def release_camera():
    """Release camera resources"""
    global camera
    with camera_lock:
        if camera is not None:
            camera.release()
            camera = None
            logger.info("Camera released")

def generate_frames():
    """Generate frames with emotion detection"""
    global detection_stats

    cam = get_camera()
    if cam is None:
        logger.error("Camera not available")
        return

    detection_stats['is_active'] = True

    try:
        while True:
            success, frame = cam.read()
            if not success:
                logger.warning("Failed to read frame")
                break

            try:
                # Convert to grayscale for emotion detection
                gray_image = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
                gray_image_3d = cv2.merge([gray_image, gray_image, gray_image])

                # Perform inference
                results = model(gray_image_3d, conf=0.5, verbose=False)
                result = results[0]

                # Process detections
                if result.boxes is not None and len(result.boxes) > 0:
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
                        color = EMOTION_COLORS.get(emotion.lower(), (255, 255, 255))

                        # Draw bounding box with glassmorphism effect
                        cv2.rectangle(frame, (x1, y1), (x2, y2), color, 3)

                        # Create label background
                        label = f"{emotion}: {confidence:.2f}"
                        font = cv2.FONT_HERSHEY_SIMPLEX
                        font_scale = 0.7
                        thickness = 2

                        (text_width, text_height), baseline = cv2.getTextSize(
                            label, font, font_scale, thickness
                        )

                        # Draw label background
                        cv2.rectangle(
                            frame,
                            (x1, y1 - text_height - 10),
                            (x1 + text_width + 10, y1),
                            color,
                            -1
                        )

                        # Draw label text
                        cv2.putText(
                            frame,
                            label,
                            (x1 + 5, y1 - 5),
                            font,
                            font_scale,
                            (0, 0, 0),
                            thickness
                        )

                # Add FPS counter
                cv2.putText(
                    frame,
                    "Live Detection Active",
                    (10, 30),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.7,
                    (0, 255, 0),
                    2
                )

            except Exception as e:
                logger.error(f"Error during detection: {str(e)}")
                # Continue with original frame if detection fails

            # Encode frame
            ret, buffer = cv2.imencode('.jpg', frame, [cv2.IMWRITE_JPEG_QUALITY, 85])
            if not ret:
                continue

            frame_bytes = buffer.tobytes()
            yield (b'--frame\r\n'
                   b'Content-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')

    except GeneratorExit:
        logger.info("Client disconnected")
    except Exception as e:
        logger.error(f"Error in frame generation: {str(e)}")
    finally:
        detection_stats['is_active'] = False

@app.route('/')
def index():
    """Render the main page"""
    return render_template('index.html')

@app.route('/video_feed')
def video_feed():
    """Video streaming route"""
    return Response(
        generate_frames(),
        mimetype='multipart/x-mixed-replace; boundary=frame'
    )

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
        'is_active': detection_stats['is_active']
    }
    return jsonify({'status': 'success', 'message': 'Statistics reset'})

@app.route('/health')
def health():
    """Health check endpoint for Render"""
    return jsonify({
        'status': 'healthy',
        'model_loaded': model is not None,
        'camera_available': camera is not None and camera.isOpened() if camera else False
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
