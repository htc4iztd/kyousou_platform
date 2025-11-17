#!/bin/bash
echo "Starting Creative.hack Platform Development Servers"

# Force C locale so libpq messages aren't localized to CP932
export LC_ALL=C
export LANG=C

# Ensure libpq/psycopg2 uses UTF-8 for server messages
export PGCLIENTENCODING=UTF8

read -p "Initialize database? (y/n): " init_db
if [ "$init_db" = "y" ] || [ "$init_db" = "Y" ]; then
    echo "Initializing database..."
    cd backend && python init_db.py
    cd ..
fi

read -p "Startup database? (y/n): " start_db
if [ "$start_db" = "y" ] || [ "$start_db" = "Y" ]; then
    echo "Startup database..."
    sudo service postgresql start
fi


read -p "Startup backend apps?(y/n):" start_backend
if [ "$start_backend" = "y" ] || [ "$start_backend" = "Y" ]; then
    echo "Starting Backend Server..."
    source creative_hack/bin/activate
    cd backend && nohup python run_server.py &
    cd ..
fi

read -p "Startup backend apps?(y/n):" start_frontend
if [ "$start_frontend" = "y" ] || [ "$start_frontend" = "Y" ]; then
    echo "Starting Frontend Server..."
    cd frontend && nohup npm run dev &
fi

echo "Development servers started!"
echo "Backend: http://localhost:8000"
echo "Frontend: http://localhost:3000"
echo "API Documentation: http://localhost:8000/docs"