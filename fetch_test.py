import urllib.request
import ssl
from html.parser import HTMLParser

class MyHTMLParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.in_form = False
        self.forms = []
        self.current_form = {}

    def handle_starttag(self, tag, attrs):
        if tag == 'form':
            self.in_form = True
            self.current_form = dict(attrs)
            self.current_form['inputs'] = []
            self.forms.append(self.current_form)
        elif tag == 'input' and self.in_form:
            self.current_form['inputs'].append(dict(attrs))

    def handle_endtag(self, tag):
        if tag == 'form':
            self.in_form = False

url = 'https://www.kookmin.ac.kr/user/scGuid/scSchedule/index.do'
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

try:
    with urllib.request.urlopen(req, context=ctx) as response:
        html = response.read().decode('utf-8')
        
        print("Status Code:", response.status)
        
        print("\n--- Searching for calendar keywords in HTML ---")
        for keyword in ['개강', '종강', '수강신청', '입학식', '졸업식', 'scSchedule/selectScSchedules.do', 'scSchedule/index.do', '데이터가 없습니다']:
            occurrences = html.count(keyword)
            print(f"'{keyword}': {occurrences} occurrences")
            
        parser = MyHTMLParser()
        parser.feed(html)
        
        print("\n--- Searching for forms that might fetch data ---")
        for form in parser.forms:
            print(f"Form action: {form.get('action', 'none')}, id: {form.get('id', 'none')}")
            for input_field in form.get('inputs', []):
                if input_field.get('type') == 'hidden':
                    print(f"  Hidden input: {input_field.get('name')} = {input_field.get('value')}")
            
except Exception as e:
    print("Error:", e)
