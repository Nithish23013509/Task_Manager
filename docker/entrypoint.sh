#!/bin/sh
set -e

export PORT="${PORT:-8080}"
envsubst '${PORT}' < /etc/nginx/templates/default.conf.template > /etc/nginx/conf.d/default.conf

java ${JAVA_OPTS:--XX:+UseContainerSupport -XX:MaxRAMPercentage=75.0} -jar /app/app.jar --server.port=8081 --server.address=127.0.0.1 &
JAVA_PID=$!

nginx -g "daemon off;" &
NGINX_PID=$!

trap 'kill -TERM "$JAVA_PID" "$NGINX_PID" 2>/dev/null || true' TERM INT

while kill -0 "$JAVA_PID" 2>/dev/null && kill -0 "$NGINX_PID" 2>/dev/null; do
    sleep 1
done

kill -TERM "$JAVA_PID" "$NGINX_PID" 2>/dev/null || true
wait "$JAVA_PID" 2>/dev/null || true
wait "$NGINX_PID" 2>/dev/null || true
exit 1
