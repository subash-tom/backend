FROM node:22-alpine

ENV NODE_ENV=production
WORKDIR /app

# Install exact locked dependencies before copying the frequently changing source.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --chown=node:node . .
USER node

EXPOSE 20000
CMD ["npm", "start"]
