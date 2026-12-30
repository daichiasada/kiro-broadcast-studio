# Lambda container image for the folktale generator (infra/folktale-generator.yml).
# Build from the repository root:   docker build -f generator/Dockerfile --build-arg FFMPEG_SHA256=<sha256 of the tarball> -t folktale-generator .
# NOT BUILT in the cloud workspace that wrote it (no Docker there). Treat as unverified until the owner builds it once.
# Node 22 on Amazon Linux 2023 (glibc 2.34). Remotion warns that it wants glibc 2.35, but a local render on the same glibc worked
# (see .kiro/specs/folktale-programs/design.md, measurement). Re-check inside the built image with scripts/measure-render.mjs.
FROM public.ecr.aws/lambda/nodejs:22

# Chrome Headless Shell runtime libraries, tar and xz for the ffmpeg archive.
RUN dnf install -y nss atk at-spi2-atk cups-libs libdrm libxkbcommon libXcomposite libXdamage libXfixes libXrandr mesa-libgbm alsa-lib pango \
      libxshmfence tar xz && dnf clean all

# ffmpeg with the loudnorm filter: a static build. The archive must be pinned by hash so the build is repeatable.
ARG FFMPEG_URL=https://johnvansickle.com/ffmpeg/releases/ffmpeg-release-amd64-static.tar.xz
ARG FFMPEG_SHA256
RUN test -n "$FFMPEG_SHA256" || (echo "Set --build-arg FFMPEG_SHA256=<sha256 of $FFMPEG_URL>" && false) \
 && curl -fsSL "$FFMPEG_URL" -o /tmp/ffmpeg.tar.xz \
 && echo "$FFMPEG_SHA256  /tmp/ffmpeg.tar.xz" | sha256sum -c - \
 && mkdir /tmp/ff && tar -xJf /tmp/ffmpeg.tar.xz -C /tmp/ff --strip-components=1 \
 && install -m 0755 /tmp/ff/ffmpeg /usr/local/bin/ffmpeg && rm -rf /tmp/ff /tmp/ffmpeg.tar.xz

# The composition, bundled once at build time, and Chrome Headless Shell for Remotion.
WORKDIR /build/media
COPY media/package.json media/package-lock.json ./
RUN npm ci
COPY media/tsconfig.json ./
COPY media/src ./src
RUN npx remotion bundle src/index.ts --out-dir=/opt/bundle \
 && npx remotion browser ensure \
 && cp -r "$(dirname "$(find node_modules/.remotion -name headless_shell -type f | head -n 1)")" /opt/chrome

# The generator. Character art reads the ghost path from the app source (generator/src/characters.mjs).
WORKDIR ${LAMBDA_TASK_ROOT}/generator
COPY generator/package.json generator/package-lock.json ./
RUN npm ci --omit=dev
COPY generator/handler.mjs generator/render.mjs generator/lambda-deps.mjs ./
COPY generator/src ./src
COPY app/src/components/kiroGhost.ts ${LAMBDA_TASK_ROOT}/app/src/components/kiroGhost.ts
RUN rm -rf /build

ENV REMOTION_SERVE_URL=/opt/bundle \
    CHROME_BIN=/opt/chrome/headless_shell \
    FFMPEG_BIN=/usr/local/bin/ffmpeg
WORKDIR ${LAMBDA_TASK_ROOT}
CMD ["generator/handler.handler"]
