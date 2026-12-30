# S3 バケット / S3 assets bucket

## 日本語

### 概要
CMスクリプト(`scripts/cm/`)、将来のCIスクリーンショット(`screenshots/`)、生成した童話番組(`programs/folktales/`)を保存する非公開S3バケットです。既存のLambdaはなく、Amplify Gen 3には単独の関数もありません。そのため、バックエンドの計算環境である `adapter-nodejs` 上のHonoサーバーが、AWS SDKで直接S3に書き込みます。ゲストが鍵(キー)を選ぶことも、任意のバイト列を書き込むこともできません。`S3_BUCKET_NAME` が未設定なら機能はオフで、従来どおり動きます。

### オーナーの作業
1. バケットを作成します(新しいAWSリソースなので承認が必要です)。

   ```
   aws cloudformation deploy \
     --stack-name kiro-broadcast-studio-assets \
     --template-file infra/s3-assets-bucket.yml \
     --region ap-northeast-1 \
     --capabilities CAPABILITY_IAM \
     --parameter-overrides AppOrigins=https://*.amplifyapp.com
   ```
   IAMマネージドポリシーを含むため `--capabilities CAPABILITY_IAM` が必要です(名前なしのポリシーなので `CAPABILITY_NAMED_IAM` は不要です)。
   `--parameter-overrides AppOrigins=...` は必須です。例の `https://*.amplifyapp.com` はブランチプレビューを含みます(S3は1つのオリジンにつき `*` を1つまで許可します)。複数のオリジンはカンマ区切りで、本番のオリジンに置き換えてください。プレーヤーは動画と字幕を `crossOrigin="anonymous"` で読み込むため、CORSルールが無い、または一致しないと字幕だけでなく動画も再生できません(プレーヤーはその番組を飛ばします)。
2. スタックの出力 `BucketName` と `AppAccessPolicyArn` を確認します。
3. `AppAccessPolicyArn` のポリシーを、Amplifyアプリのコンピュートロールにアタッチします。
4. AmplifyのS3統合をアプリ/環境に追加し、このバケットを指定します。正確なCLIサブコマンドは**未確認**です(`integration-aws.md` が参照できないため)。コンソールを使うか、`aws amplifygen3 help` で確認してください。
5. 環境変数 `S3_BUCKET_NAME` にバケット名を設定します(統合が注入する変数名は**未確認**なので、必要なら `S3_BUCKET_NAME` に対応付けてください)。`S3_REGION` は省略可です(既定 `ap-northeast-1`)。
6. 再デプロイします(統合は次回デプロイで反映されます。`.kiro/skills/deploy-preview/SKILL.md` を参照)。
7. 確認: アプリから `/api/cm` を呼び、`aws s3 ls s3://<バケット名>/scripts/cm/ --region ap-northeast-1` でオブジェクトが増えることを確認します。

### 費用の目安
- S3 Standard(ap-northeast-1)は約 0.025 USD/GB・月。リクエスト料金は1回あたり1セントの数分の1です。
- スクリプトは1件数KBで、カタログのIDの組み合わせに限られるため、月額は1セント未満の見込みです。
- スクリーンショットは30日で自動削除します。
- SSE-S3は追加料金なし。KMSは使わないので、リクエストごとのKMS料金もありません。
- Lambdaは使わないので、Lambda料金もありません。

### トレードオフ
アプリ経由のリクエストには6 MBの上限があります。大きなファイル(将来の音声・動画)には署名付きURLが必要ですが、現時点では意図的に公開していません。

### 注意
- バケットは `DeletionPolicy: Retain` です。スタックを削除してもバケットは残ります。
- CIにはAWS認証情報がないため、スクリーンショットのS3移行(#33)は未配線です。`storage.putScreenshot` は準備済みです。

### 童話プログラム(`programs/folktales/`)と生成Lambda
- 青空文庫の童話から生成した番組(動画・音声・字幕・マニフェスト)は `programs/folktales/<作品ID>/` にだけ保存します。`AppAccessPolicy` には、このプレフィックスの `GetObject`(署名付きURLの発行用)だけを追加しました。書き込みは下記のLambdaだけが行います。
- 生成Lambdaは `infra/folktale-generator.yml` です(コンテナイメージ、タイムアウト1800秒、メモリ10,240 MB、一時領域10,240 MB、非同期呼び出しの再試行0)。ロールの権限は、Nova用の `bedrock:InvokeModel`、`polly:SynthesizeSpeech`、`programs/folktales/*` への `s3:PutObject`/`s3:GetObject`、バケットへの `s3:ListBucket`(無いキーを404で判定するため。`s3:prefix` 条件はHeadObjectに効かないので付けません)、自分自身への `lambda:InvokeFunction`(次の段階の呼び出し)、ログだけです。DynamoDBは使いません。
- **オーナーの作業(新しいAWSリソースなので承認が必要です。エージェントは適用しません):**
  1. ECRリポジトリを用意し、リポジトリのルートで `docker build -f generator/Dockerfile --build-arg FFMPEG_SHA256=<ハッシュ> -t folktale-generator .` を実行してイメージをプッシュします。このイメージはクラウド作業環境ではビルドしていません(Dockerがないため)。
  2. `aws cloudformation deploy --stack-name kiro-broadcast-studio-folktale --template-file infra/folktale-generator.yml --region ap-northeast-1 --capabilities CAPABILITY_IAM --parameter-overrides AssetsBucketName=<バケット名> ImageUri=<イメージURI>`
  3. 出力 `InvokePolicyArn` のポリシーをAmplifyアプリのコンピュートロールにアタッチします(このLambda1つだけを呼べます)。
  4. このLambdaはPostgreSQLに書き込みません。ジョブ状態と作業ファイルはすべてS3(`job.json` など)に保存されます。データベースのテーブルは読み取り側のために作成されたもので、書き込み経路(ロールやData API)はオーナーの判断と、実際のAmplifyデータベースでの確認が必要な今後の課題です(`design.md`)。
  5. Remotionのライセンス(3人以下など)をオーナーが確認します(`design.md`)。
- 費用の目安は `.kiro/specs/folktale-programs/design.md` の「Per-tale cost estimate」を参照してください(見積もりであり、実測ではありません)。

## English

### Overview
A private S3 bucket for CM scripts (`scripts/cm/`), future CI screenshots (`screenshots/`) and generated folktale programs (`programs/folktales/`). There is no existing Lambda, and Amplify Gen 3 has no standalone functions. The Hono server running on `adapter-nodejs` is the backend compute, so it writes to S3 directly with the AWS SDK. Guests cannot choose a key or upload arbitrary bytes. With `S3_BUCKET_NAME` unset the feature is off and the app behaves as before.

### Owner steps
1. Create the bucket (a new AWS resource, so it needs approval).

   ```
   aws cloudformation deploy \
     --stack-name kiro-broadcast-studio-assets \
     --template-file infra/s3-assets-bucket.yml \
     --region ap-northeast-1 \
     --capabilities CAPABILITY_IAM \
     --parameter-overrides AppOrigins=https://*.amplifyapp.com
   ```
   `--capabilities CAPABILITY_IAM` is needed because the template contains an IAM managed policy (it is unnamed, so `CAPABILITY_NAMED_IAM` is not needed).
   `--parameter-overrides AppOrigins=...` is required. The example `https://*.amplifyapp.com` covers branch previews (S3 allows one `*` per origin). Comma separate several origins and replace the example with your real origins. The player loads the video and captions with `crossOrigin="anonymous"`, so a missing or non-matching CORS rule makes the video itself fail to play (the player then skips the program), not only the captions.
   The presigned URL lasts 3,600 s but stops working earlier if the signing credentials expire first. Check the Amplify compute role's session lifetime.
2. Read the stack outputs `BucketName` and `AppAccessPolicyArn`.
3. Attach the policy in `AppAccessPolicyArn` to the Amplify app compute role.
4. Add the Amplify s3 integration to the app/environment and point it at this bucket. The exact CLI subcommand is **UNVERIFIED** because `integration-aws.md` is not available. Use the console, or run `aws amplifygen3 help`.
5. Set the environment variable `S3_BUCKET_NAME` to the bucket name. The variable name the integration injects is **UNVERIFIED**; map it to `S3_BUCKET_NAME` if it differs. `S3_REGION` is optional (default `ap-northeast-1`).
6. Redeploy. Integrations apply on the next deploy (see `.kiro/skills/deploy-preview/SKILL.md`).
7. Verify: call `/api/cm` from the app, then run `aws s3 ls s3://<bucket-name>/scripts/cm/ --region ap-northeast-1` and check that an object appears.

### Cost notes
- S3 Standard in ap-northeast-1 is about 0.025 USD per GB-month. Requests cost a fraction of a cent.
- Scripts are a few KB each and limited to combinations of catalog ids, so expect under 1 cent per month.
- Screenshots expire after 30 days.
- SSE-S3 has no extra charge. KMS is not used, so there is no per-request KMS cost.
- No Lambda is used, so there is no Lambda cost.

### Trade-off
A 6 MB request cap applies to requests through the app. Large files (future audio or video) need presigned URLs, which are intentionally not exposed yet.

### Notes
- The bucket has `DeletionPolicy: Retain`. Deleting the stack leaves the bucket in place.
- CI has no AWS credentials, so moving screenshots to S3 (#33) is not wired. `storage.putScreenshot` is ready.

### Folktale programs (`programs/folktales/`) and the generator Lambda
- Programs generated from Aozora Bunko folktales (video, audio, captions, manifest) are stored only under `programs/folktales/<work-id>/`. `AppAccessPolicy` gains `GetObject` on that prefix only, so the app can sign GET URLs. Only the Lambda below writes there.
- The generator Lambda is `infra/folktale-generator.yml` (container image, timeout 1,800 s, memory 10,240 MB, ephemeral storage 10,240 MB, no retries for asynchronous invokes). Its role allows: `bedrock:InvokeModel` for the Nova model, `polly:SynthesizeSpeech`, `s3:PutObject` and `s3:GetObject` on `programs/folktales/*`, `s3:ListBucket` on the bucket (so a missing key answers 404 instead of 403; no `s3:prefix` condition, because S3 sends that key only with list requests and HeadObject would get 403), `lambda:InvokeFunction` on itself (to start the next stage), and logs. No DynamoDB.
- **Owner steps (new AWS resources, so approval is needed; agents do not apply them):**
  1. Create an ECR repository, run `docker build -f generator/Dockerfile --build-arg FFMPEG_SHA256=<hash> -t folktale-generator .` from the repository root and push the image. The image has NOT been built in the cloud workspace (no Docker there).
  2. `aws cloudformation deploy --stack-name kiro-broadcast-studio-folktale --template-file infra/folktale-generator.yml --region ap-northeast-1 --capabilities CAPABILITY_IAM --parameter-overrides AssetsBucketName=<bucket-name> ImageUri=<image-uri>`
  3. Attach the policy in the output `InvokePolicyArn` to the Amplify app compute role (it can invoke this one function only).
  4. This Lambda does not write to PostgreSQL. Job state and work files live only in S3 (`job.json` and the other files). The database tables exist for the read side; a write path (a role, the Data API) is a follow-up that needs an owner decision and verification on a real Amplify database (`design.md`).
  5. The owner confirms the Remotion license status (3 people or fewer, and so on; see `design.md`).
- For cost, see "Per-tale cost estimate" in `.kiro/specs/folktale-programs/design.md` (an estimate, not a measurement).
