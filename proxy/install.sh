#!/bin/sh
# Sets the relay up on a fresh Ubuntu or Debian server. Run as root in a folder that holds this file, home.mjs, worker.js,
# gldani-buses.service and settings.json. Running it again updates the relay.
set -eu
cd "$(dirname "$0")"; [ "$(id -u)" = 0 ] || { echo 'Run this as root'; exit 1; }
for f in home.mjs worker.js gldani-buses.service; do [ -f "$f" ] || { echo "$f is missing"; exit 1; }; done
[ -f settings.json ] || [ -f /etc/gldani-buses/settings.json ] || { echo 'settings.json is missing'; exit 1; }
major() { /usr/bin/node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0; }
if [ "$(major)" -lt 22 ]; then
  export DEBIAN_FRONTEND=noninteractive; apt-get update -q; apt-get install -yq ca-certificates curl gnupg
  curl -fsSL https://deb.nodesource.com/gpgkey/nodesource.gpg.key | gpg --dearmor --yes -o /usr/share/keyrings/nodesource.gpg
  echo 'deb [signed-by=/usr/share/keyrings/nodesource.gpg] https://deb.nodesource.com/node_22.x nodistro main' > /etc/apt/sources.list.d/nodesource.list
  apt-get update -q; apt-get install -yq nodejs; [ "$(major)" -ge 22 ] || { echo 'Node 22 could not be installed'; exit 1; }
fi
install -d -m 755 /opt/gldani-buses; install -m 644 home.mjs worker.js /opt/gldani-buses/; echo '{"type":"module"}' > /opt/gldani-buses/package.json
install -d -m 700 /etc/gldani-buses; if [ -f settings.json ]; then install -m 600 settings.json /etc/gldani-buses/settings.json; rm settings.json; fi
# A server TTC refuses is of no use, so nothing is started there
CREDENTIALS_DIRECTORY=/etc/gldani-buses /usr/bin/node /opt/gldani-buses/home.mjs check
install -m 644 gldani-buses.service /etc/systemd/system/; systemctl daemon-reload; systemctl enable gldani-buses; systemctl restart gldani-buses
sleep 5; systemctl --no-pager --lines=5 status gldani-buses
