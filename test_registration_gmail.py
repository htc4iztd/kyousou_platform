#!/usr/bin/env python3
import json
import urllib.request
import urllib.parse

def test_registration():
    url = "http://localhost:8000/auth/register"
    data = {
        "username": "testuser456",
        "email": "htc4iztd333@gmail.com",
        "password": "testpass123",
        "full_name": "Test User Gmail",
        "department": "IT",
        "role": "user"
    }
    
    json_data = json.dumps(data).encode('utf-8')
    
    req = urllib.request.Request(
        url,
        data=json_data,
        headers={'Content-Type': 'application/json'}
    )
    
    try:
        with urllib.request.urlopen(req) as response:
            print(f"Status: {response.status}")
            print(f"Response: {response.read().decode('utf-8')}")
            print("\n✅ Registration successful!")
            print("📧 Please check htc4iztd333@gmail.com for the verification email from Amazon SES")
    except urllib.error.HTTPError as e:
        print(f"HTTP Error: {e.code}")
        print(f"Response: {e.read().decode('utf-8')}")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    test_registration()
