# Face Emotion Detection - Real-Time Web Application

A stunning real-time face emotion detection web application powered by YOLOv11 and Flask, featuring a modern glassmorphism black theme UI.

![Face Emotion Detection](val_batch1_pred.jpg)

## Features

### Core Functionality
- **Real-Time Detection**: Instant emotion detection from webcam feed
- **5 Emotion Classes**: Detects Happy, Sad, Angry, Neutral, and Surprise
- **High Accuracy**: Powered by custom-trained YOLOv11 model
- **Live Statistics**: Real-time detection stats and emotion breakdown
- **Web-Based Interface**: Access from any device with a browser

### UI/UX Features
- **Glassmorphism Design**: Modern glass-effect black theme
- **Responsive Layout**: Works on desktop, tablet, and mobile
- **Animated Elements**: Smooth animations and transitions
- **Real-Time Updates**: Auto-refreshing statistics every 2 seconds
- **Interactive Controls**: Reset statistics, view emotion breakdown

### Technical Features
- **Flask Backend**: Robust Python web framework
- **Video Streaming**: Efficient MJPEG streaming
- **Thread-Safe**: Proper camera resource management
- **Production Ready**: Configured for Render deployment
- **Health Monitoring**: Health check endpoints
- **Error Handling**: Comprehensive error handling and logging

## Technology Stack

- **Backend**: Flask, Python 3.11
- **ML Framework**: Ultralytics YOLOv11
- **Computer Vision**: OpenCV
- **Model Format**: ONNX (optimized inference)
- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Styling**: Custom CSS with Glassmorphism effects
- **Server**: Gunicorn (production)
- **Deployment**: Render

## Project Structure

```
Yolo11-Face-Emotion-Detection/
├── app.py                          # Main Flask application
├── best.onnx                       # Trained YOLOv11 model
├── requirements.txt                # Python dependencies
├── render.yaml                     # Render deployment config
├── Procfile                        # Process specification
├── runtime.txt                     # Python version
├── .env.example                    # Environment variables template
├── .gitignore                      # Git ignore file
├── README.md                       # This file
├── LICENSE                         # MIT License
├── templates/
│   └── index.html                  # Main HTML template
├── static/
│   ├── css/
│   │   └── style.css              # Glassmorphism styles
│   └── js/
│       └── script.js              # Frontend JavaScript
└── Face_Emotion_Detection_Yolo_11.ipynb  # Training notebook

```

## Installation

### Prerequisites
- Python 3.11 or higher
- Webcam/Camera
- pip (Python package manager)

### Local Setup

1. **Clone the repository**
```bash
git clone https://github.com/romeo2badboy-rgb/Yolo11-Face-Emotion-Detection.git
cd Yolo11-Face-Emotion-Detection
```

2. **Create a virtual environment**
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. **Install dependencies**
```bash
pip install --upgrade pip
pip install -r requirements.txt
```

4. **Set up environment variables**
```bash
cp .env.example .env
# Edit .env with your configuration
```

5. **Run the application**
```bash
python app.py
```

6. **Open your browser**
```
http://localhost:5000
```

## Deployment on Render

### Quick Deploy

1. **Fork this repository** to your GitHub account

2. **Sign up for Render** at [render.com](https://render.com)

3. **Create a new Web Service**
   - Click "New +" → "Web Service"
   - Connect your GitHub repository
   - Render will auto-detect the `render.yaml` configuration

4. **Configure (automatic from render.yaml)**
   - Build Command: `pip install --upgrade pip && pip install -r requirements.txt`
   - Start Command: `gunicorn --bind 0.0.0.0:$PORT --workers 2 --threads 4 --timeout 120 app:app`
   - Environment: Production
   - Plan: Free

5. **Deploy**
   - Click "Create Web Service"
   - Wait for deployment (5-10 minutes)
   - Your app will be live at: `https://your-app-name.onrender.com`

### Manual Deploy

If you prefer manual configuration:

```bash
# Install Render CLI
npm install -g render-cli

# Login to Render
render login

# Deploy
render deploy
```

### Environment Variables on Render

The following environment variables are automatically configured:
- `PORT`: Automatically set by Render
- `FLASK_ENV`: Set to `production`
- `SECRET_KEY`: Auto-generated secure key

Additional optional variables:
- `CONFIDENCE_THRESHOLD`: Detection confidence (default: 0.5)
- `CAMERA_WIDTH`: Camera resolution width (default: 640)
- `CAMERA_HEIGHT`: Camera resolution height (default: 480)

## Usage

### Web Interface

1. **Open the application** in your browser
2. **Allow camera access** when prompted
3. **Position your face** in front of the camera
4. **View real-time detection** with emotion labels
5. **Monitor statistics** in the dashboard
6. **Reset stats** anytime using the Reset button

### API Endpoints

#### `GET /`
Main application interface

#### `GET /video_feed`
MJPEG video stream with emotion detection

#### `GET /api/stats`
Get current detection statistics
```json
{
  "total_detections": 150,
  "emotions_detected": {
    "happy": 45,
    "neutral": 60,
    "sad": 20,
    "angry": 15,
    "surprise": 10
  },
  "is_active": true
}
```

#### `GET /api/reset_stats`
Reset detection statistics
```json
{
  "status": "success",
  "message": "Statistics reset"
}
```

#### `GET /health`
Health check endpoint for monitoring
```json
{
  "status": "healthy",
  "model_loaded": true,
  "camera_available": true
}
```

## Model Information

The YOLOv11 model is trained to detect 5 emotion classes:

| Emotion | Color | Description |
|---------|-------|-------------|
| Happy | Green | Positive, joyful expression |
| Sad | Blue | Downcast, melancholic expression |
| Angry | Red | Intense, upset expression |
| Neutral | Cyan | Calm, expressionless state |
| Surprise | Yellow | Shocked, amazed expression |

### Model Performance
- **Format**: ONNX (optimized)
- **Input**: Grayscale 3-channel images
- **Confidence Threshold**: 0.5 (configurable)
- **Inference Speed**: ~30 FPS (depends on hardware)

## Development

### Running in Development Mode

```bash
export FLASK_ENV=development
python app.py
```

### Project Dependencies

Core dependencies:
- `Flask==3.0.0` - Web framework
- `opencv-python-headless==4.8.1.78` - Computer vision
- `ultralytics==8.1.0` - YOLOv11 framework
- `onnxruntime==1.16.3` - Model inference
- `gunicorn==21.2.0` - Production server

### Adding New Features

1. **Backend**: Modify `app.py`
2. **Frontend**: Edit templates and static files
3. **Styling**: Update `static/css/style.css`
4. **JavaScript**: Modify `static/js/script.js`

## Performance Optimization

### Tips for Better Performance

1. **Adjust Confidence Threshold**: Lower for more detections, higher for accuracy
2. **Camera Resolution**: Lower resolution = faster processing
3. **Workers**: Increase Gunicorn workers for more concurrent users
4. **Caching**: Add caching for static assets
5. **CDN**: Use CDN for better global performance

### Resource Requirements

- **CPU**: 2 cores minimum (4 cores recommended)
- **RAM**: 1 GB minimum (2 GB recommended)
- **Bandwidth**: ~1-2 Mbps per concurrent user
- **Storage**: ~500 MB (including model)

## Troubleshooting

### Camera Not Working

**Issue**: Camera feed not displaying
**Solutions**:
- Grant camera permissions in browser
- Check if camera is being used by another application
- Try different browser (Chrome/Firefox recommended)
- Restart the application

### Model Loading Errors

**Issue**: Model fails to load
**Solutions**:
- Verify `best.onnx` exists in root directory
- Check file integrity (not corrupted)
- Ensure sufficient RAM available
- Check ONNX runtime installation

### Deployment Issues

**Issue**: Render deployment fails
**Solutions**:
- Verify all files are committed to Git
- Check `requirements.txt` for version conflicts
- Review Render logs for specific errors
- Ensure Python version matches `runtime.txt`

### High Latency

**Issue**: Slow detection or video lag
**Solutions**:
- Reduce camera resolution in `.env`
- Lower confidence threshold
- Check network bandwidth
- Upgrade Render plan for more resources

## Browser Compatibility

| Browser | Version | Support |
|---------|---------|---------|
| Chrome | 90+ | Full |
| Firefox | 88+ | Full |
| Safari | 14+ | Full |
| Edge | 90+ | Full |
| Opera | 76+ | Full |

**Note**: Camera access requires HTTPS in production

## Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Acknowledgments

- **YOLOv11**: [Ultralytics](https://github.com/ultralytics/ultralytics)
- **Flask**: [Pallets Projects](https://palletsprojects.com/)
- **OpenCV**: [OpenCV Team](https://opencv.org/)
- **Design Inspiration**: Modern glassmorphism UI trends

## Support

For issues, questions, or contributions:
- **GitHub Issues**: [Create an issue](https://github.com/romeo2badboy-rgb/Yolo11-Face-Emotion-Detection/issues)
- **Email**: your-email@example.com
- **Documentation**: This README

## Roadmap

- [ ] Add more emotion classes (fear, disgust, contempt)
- [ ] Multi-face detection support
- [ ] Emotion history tracking and charts
- [ ] Export statistics as CSV/JSON
- [ ] Dark/Light theme toggle
- [ ] Mobile app version
- [ ] API authentication
- [ ] Webhook notifications
- [ ] Integration with analytics platforms

## Screenshots

### Main Interface
Modern glassmorphism black theme with real-time video feed

### Statistics Dashboard
Live emotion breakdown and detection counts

### Mobile Responsive
Fully responsive design for all devices

---

**Built with ❤️ using YOLOv11, Flask, and modern web technologies**

**Star ⭐ this repository if you find it helpful!**
