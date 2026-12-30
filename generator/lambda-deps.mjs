// Builds the real AWS clients for the Lambda. Not imported by tests: they inject mocks into createHandler instead.
// None of this has been run against live AWS from the cloud workspace (no Bedrock, Polly, S3, Lambda or Data API calls were made).
import { execFile } from 'node:child_process'
import { createConverseModel, NOVA_LITE_MODEL_ID } from './src/model.mjs'
import { createDataApiStore, createJobStore, createRdsDataExecutor, createS3JobStore } from './src/store.mjs'
import { createFolktaleReader, createFolktaleWriter } from './src/s3.mjs'
import { createRenderer } from './render.mjs'

const need = (env, name) => {
  if (!env[name]) throw new Error(`Environment variable ${name} is required`)
  return env[name]
}

export function ffmpegRunner(bin = 'ffmpeg') {
  return (args) => new Promise((resolve, reject) => {
    execFile(bin, ['-hide_banner', '-nostdin', ...args], { maxBuffer: 64 * 1024 * 1024, encoding: 'utf8' }, (err, stdout, stderr) => {
      if (err) reject(new Error(String(stderr).slice(-1000) || err.message))
      else resolve({ stdout, stderr })
    })
  })
}

export async function buildDeps(env) {
  const region = env.AWS_REGION ?? 'ap-northeast-1'
  const bucket = need(env, 'S3_BUCKET_NAME')
  const [{ S3Client, PutObjectCommand, GetObjectCommand, HeadObjectCommand }, { BedrockRuntimeClient, ConverseCommand }, { PollyClient, SynthesizeSpeechCommand },
    { LambdaClient, InvokeCommand }, remotion] = await Promise.all([
    import('@aws-sdk/client-s3'), import('@aws-sdk/client-bedrock-runtime'), import('@aws-sdk/client-polly'),
    import('@aws-sdk/client-lambda'), import('@remotion/renderer'),
  ])
  const s3 = { client: new S3Client({ region }), bucket, PutCommand: PutObjectCommand, GetCommand: GetObjectCommand, HeadCommand: HeadObjectCommand }
  const reader = createFolktaleReader({ client: s3.client, bucket, Command: GetObjectCommand, HeadCommand: HeadObjectCommand })
  const writer = createFolktaleWriter({ client: s3.client, bucket, Command: PutObjectCommand })

  let primary
  if (env.DB_RESOURCE_ARN && env.DB_SECRET_ARN && env.DB_NAME) {
    const { RDSDataClient, ExecuteStatementCommand } = await import('@aws-sdk/client-rds-data')
    primary = createDataApiStore({
      execute: createRdsDataExecutor({ client: new RDSDataClient({ region }), Command: ExecuteStatementCommand, resourceArn: env.DB_RESOURCE_ARN, secretArn: env.DB_SECRET_ARN, database: env.DB_NAME }),
    })
  }

  const runFfmpeg = ffmpegRunner(env.FFMPEG_BIN ?? 'ffmpeg')
  return {
    s3,
    model: createConverseModel({ client: new BedrockRuntimeClient({ region: env.BEDROCK_REGION ?? region }), Command: ConverseCommand, modelId: env.BEDROCK_MODEL_ID ?? NOVA_LITE_MODEL_ID }),
    polly: { client: new PollyClient({ region }), Command: SynthesizeSpeechCommand, voiceId: env.POLLY_VOICE_ID ?? 'Joanna', engine: env.POLLY_ENGINE ?? 'neural' },
    lambda: { client: new LambdaClient({ region }), Command: InvokeCommand, functionName: need(env, 'AWS_LAMBDA_FUNCTION_NAME') },
    store: createJobStore({ primary, fallback: createS3JobStore({ reader, writer }) }),
    renderPart: createRenderer({
      serveUrl: need(env, 'REMOTION_SERVE_URL'), renderMedia: remotion.renderMedia, selectComposition: remotion.selectComposition, runFfmpeg,
      browserExecutable: env.CHROME_BIN ?? null,
    }),
  }
}
