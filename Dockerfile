FROM node:22-slim

WORKDIR /app

COPY . .

RUN npm install && npm run build

ENV NODE_ENV=production
ENV PORT=8080

EXPOSE 8080

CMD ["npm", "start"]
