FROM node:20-alpine
WORKDIR /app
COPY package.json server.mjs ./
RUN npm install --omit=dev
COPY public ./public
ENV HOST=0.0.0.0 PORT=4174 NODE_ENV=production
EXPOSE 4174
CMD ["node", "server.mjs"]
