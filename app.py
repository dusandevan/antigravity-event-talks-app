from flask import Flask, render_template, jsonify, request
import requests
import xml.etree.ElementTree as ET
from bs4 import BeautifulSoup
import os

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def fetch_and_parse_feed():
    try:
        response = requests.get(FEED_URL, timeout=10)
        if response.status_code != 200:
            return None, f"Failed to fetch feed, status code: {response.status_code}"
        
        root = ET.fromstring(response.content)
        ns = {'atom': 'http://www.w3.org/2005/Atom'}
        entries = []
        
        for entry_el in root.findall('atom:entry', ns):
            title_el = entry_el.find('atom:title', ns)
            title = title_el.text if title_el is not None else "Unknown Date"
            
            link_el = entry_el.find('atom:link', ns)
            link = link_el.attrib.get('href') if link_el is not None else ""
            
            content_el = entry_el.find('atom:content', ns)
            content_html = content_el.text if content_el is not None else ""
            
            # Parse HTML content into sub-updates
            soup = BeautifulSoup(content_html, 'html.parser')
            updates = []
            current_type = "Update"
            current_html_blocks = []
            
            # Iterate through child elements to split by <h3> headings
            for child in soup.contents:
                if child.name == 'h3':
                    if current_html_blocks:
                        update_text_html = "".join(str(c) for c in current_html_blocks).strip()
                        temp_soup = BeautifulSoup(update_text_html, 'html.parser')
                        raw_text = temp_soup.get_text().strip()
                        updates.append({
                            'type': current_type,
                            'content_html': update_text_html,
                            'raw_text': raw_text
                        })
                        current_html_blocks = []
                    current_type = child.get_text().strip()
                elif child.name is not None:
                    current_html_blocks.append(child)
            
            # Save the final block of content
            if current_html_blocks:
                update_text_html = "".join(str(c) for c in current_html_blocks).strip()
                temp_soup = BeautifulSoup(update_text_html, 'html.parser')
                raw_text = temp_soup.get_text().strip()
                updates.append({
                    'type': current_type,
                    'content_html': update_text_html,
                    'raw_text': raw_text
                })
            
            entries.append({
                'date': title,
                'link': link,
                'updates': updates
            })
            
        return entries, None
    except ET.ParseError as pe:
        return None, f"Failed to parse XML content: {str(pe)}"
    except requests.RequestException as re:
        return None, f"Network error fetching feed: {str(re)}"
    except Exception as e:
        return None, f"Unexpected error: {str(e)}"

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    # Allow a force refresh parameter
    entries, error = fetch_and_parse_feed()
    if error:
        return jsonify({'success': False, 'error': error}), 500
    return jsonify({'success': True, 'data': entries})

if __name__ == '__main__':
    app.run(debug=True, port=5000)
