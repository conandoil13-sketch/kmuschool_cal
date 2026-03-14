from flask import Flask, jsonify, send_from_directory
from kmu_calendar import get_calendar_data
import os

app = Flask(__name__, static_folder='static')

@app.route('/api/schedule', methods=['GET'])
def api_schedule():
    data = get_calendar_data()
    return jsonify(data)

@app.route('/', methods=['GET'])
def index():
    return send_from_directory('static', 'index.html')

@app.route('/<path:path>', methods=['GET'])
def static_files(path):
    return send_from_directory('static', path)

if __name__ == '__main__':
    # Make sure static directory exists
    os.makedirs('static', exist_ok=True)
    app.run(debug=True, port=5000)
