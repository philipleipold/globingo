FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
# Refuse to start without login data instead of serving a wall nobody can pass.
CMD ["sh", "-c", "[ -n \"$AUTH_USER\" ] && [ -n \"$AUTH_HASH\" ] || { echo 'AUTH_USER and AUTH_HASH must be set' >&2; exit 1; }; exec caddy run --config /etc/caddy/Caddyfile --adapter caddyfile"]
