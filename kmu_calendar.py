import urllib.request
import ssl
from html.parser import HTMLParser
import re

class CalendarParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.in_tbody = False
        self.in_tr = False
        self.in_td = False
        self.current_row = []
        self.current_cell = ""
        self.schedule = []
        
    def handle_starttag(self, tag, attrs):
        if tag == 'tbody':
            self.in_tbody = True
        elif tag == 'tr' and self.in_tbody:
            self.in_tr = True
            self.current_row = []
        elif tag == 'td' and self.in_tr:
            self.in_td = True
            self.current_cell = ""
            
    def handle_endtag(self, tag):
        if tag == 'tbody':
            self.in_tbody = False
        elif tag == 'tr' and self.in_tr:
            self.in_tr = False
            # Clean up empty/whitespace-only cells
            cleaned_row = [cell for cell in self.current_row if cell]
            if cleaned_row:
                self.schedule.append(cleaned_row)
        elif tag == 'td' and self.in_td:
            self.in_td = False
            cleaned_text = re.sub(r'\s+', ' ', self.current_cell).strip()
            self.current_row.append(cleaned_text)

    def handle_data(self, data):
        if self.in_td:
            self.current_cell += data

def get_calendar_data():
    url = 'https://www.kookmin.ac.kr/user/scGuid/scSchedule/index.do'
    req = urllib.request.Request(url, headers={
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml'
    })
    
    ctx = ssl.create_default_context()
    ctx.check_hostname = False
    ctx.verify_mode = ssl.CERT_NONE
    
    try:
        with urllib.request.urlopen(req, context=ctx) as response:
            if response.status != 200:
                return {"error": f"Failed to fetch data. Status code: {response.status}"}
                
            html = response.read().decode('utf-8')
            
            if "등록된 데이터가 없습니다" in html and "<tbody>" not in html:
                return {"error": "등록된 학사일정 데이터가 없습니다."}
                
            parser = CalendarParser()
            parser.feed(html)
            
            parsed_data = []
            for row in parser.schedule:
                if len(row) >= 3:
                    parsed_data.append({
                        "month": row[0],
                        "date_range": row[1],
                        "event_name": row[2]
                    })
                elif len(row) == 2:
                    # Fallback in case there are only two columns
                    parsed_data.append({
                        "month": "N/A",
                        "date_range": row[0],
                        "event_name": row[1]
                    })

            return {"schedule": parsed_data}
            
    except Exception as e:
        return {"error": str(e)}

def save_calendar_data():
    import json
    import os
    
    data = get_calendar_data()
    
    # Ensure static directory exists
    os.makedirs('static', exist_ok=True)
    
    file_path = os.path.join('static', 'schedule.json')
    try:
        with open(file_path, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
        print(f"Successfully saved calendar data to {file_path}")
    except Exception as e:
        print(f"Error saving data: {e}")

if __name__ == "__main__":
    save_calendar_data()
