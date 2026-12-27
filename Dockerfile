# El sitio se construye en CI (npm run build) antes de esta imagen:
# aqui solo se copia dist/. Solo la usa la revision iam del cluster (amd64): la web publica va en Workers.
FROM nginx/nginx-unprivileged:1.31.11-alpine@sha256:7ed6972cf804e680256d3dabe6e60e74eb47ea5ca385e9bb82e49d534cc9d6c5

# Lo sobreescribe el Deployment con el nombre del nodo (downward API).
ENV NODE_NAME=desconocido

# dist-preview: build con SHOW_DRAFTS=1 para la imagen <sha8>-preview de la instancia de revision.
ARG DIST=dist

COPY --chown=101:101 nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --chown=101:101 nginx/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --chown=101:101 ${DIST}/ /usr/share/nginx/html/

EXPOSE 8080
