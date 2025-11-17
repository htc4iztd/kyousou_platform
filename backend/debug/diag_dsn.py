import os
s = os.getenv("DATABASE_URL")
print("DATABASE_URL repr:", repr(s))
if s is not None:
    b = s.encode("utf-8", errors="surrogateescape")
    print("bytes (utf-8 with surrogateescape):", b[:200])
    for i, byte in enumerate(b[:120]):
        print(i, hex(byte), end="; ")
    print()

for k in ("DB_USER","DB_PASSWORD","DB_HOST","DB_PORT","DB_NAME"):
    v = os.getenv(k)
    print(f"{k} repr:", repr(v))
    if v is not None:
        print(f"{k} bytes:", v.encode("utf-8", errors="surrogateescape")[:80])