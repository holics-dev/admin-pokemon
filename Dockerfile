FROM oven/bun:1 AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL
RUN bun run build

FROM oven/bun:1
WORKDIR /app
RUN bun add serve
COPY --from=build /app/dist ./dist
EXPOSE 3000
CMD ["bunx", "serve", "dist", "-s", "-l", "3000"]
