#!/usr/bin/env python3
import urllib.request
import urllib.error

def test_email_verification():
    token = "38adb77b-0d91-4107-bbaf-eb98625ac596"
    url = f"http://localhost:8000/auth/verify-email/{token}"
    
    print(f"Testing email verification with token: {token}")
    print(f"URL: {url}")
    
    req = urllib.request.Request(url, method='GET')
    
    try:
        with urllib.request.urlopen(req) as response:
            print(f"Status: {response.status}")
            response_text = response.read().decode('utf-8')
            print(f"Response: {response_text}")
            print("\n✅ Email verification successful!")
    except urllib.error.HTTPError as e:
        print(f"HTTP Error: {e.code}")
        try:
            error_response = e.read().decode('utf-8')
            print(f"Error Response: {error_response}")
        except:
            print("Could not read error response")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    test_email_verification()
