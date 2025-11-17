#!/usr/bin/env python3
import json
import urllib.request
import urllib.parse
import time

def test_registration():
    # Use a unique email with timestamp to avoid duplicates
    timestamp = str(int(time.time()))
    url = "http://localhost:8000/auth/register"
    data = {
        "username": f"testuser{timestamp}",
        "email": f"test{timestamp}@example.com",
        "password": "testpass123",
        "full_name": "Test User New",
        "department": "IT",
        "role": "user"
    }
    
    print(f"Testing registration with email: {data['email']}")
    
    json_data = json.dumps(data).encode('utf-8')
    
    req = urllib.request.Request(
        url,
        data=json_data,
        headers={'Content-Type': 'application/json'}
    )
    
    try:
        with urllib.request.urlopen(req) as response:
            print(f"Status: {response.status}")
            response_text = response.read().decode('utf-8')
            print(f"Response: {response_text}")
            print("\n✅ Registration successful!")
            print("📧 Check server logs for SES email sending status")
            print(f"📧 Verification email should be sent to: {data['email']}")
    except urllib.error.HTTPError as e:
        print(f"HTTP Error: {e.code}")
        print(f"Response: {e.read().decode('utf-8')}")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    test_registration()
