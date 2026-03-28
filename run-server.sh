#!/bin/bash
cd /home/z/my-project/.next/standalone
while true; do
  node server.js
  echo "Server stopped, restarting..."
  sleep 2
done
