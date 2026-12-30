# S3 バケット / S3 assets bucket

## 日本語

### 概要
CMスクリプト(`scripts/cm/`)と、将来のCIスクリーンショット(`screenshots/`)を保存する非公開S3バケットです。既存のLambdaはなく、Amplify Gen 3には単独の関数もありません。そのため、バックエンドの計算環境である `adapter-nodejs` 上のHonoサーバーが、AWS SDKで直接S3に書き込みます。ゲストが鍵(キー)を選ぶことも、任意のバイト列を書き込むこともできません。`S3_BUCKET_NAME` が未設定なら機能はオフで、従来どおり動きます。

### オーナーの作業
1. バケットを作成します(新しいAWSリソースなので承認が必要です)。

   ```
   aws cloudformation deploy \
     --stack-name kiro-broadcast-studio-assets \
     --template-file infra/s3-assets-bucket.yml \
     --region ap-northeast-1 \
     --capabilities CAPABILITY_IAM
   ```
   IAMマネージドポリシーを含むため `--capabilities CAPABILITY_IAM` が必要です(名前なしのポリシーなので `CAPABILITY_NAMED_IAM` は不要です)。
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

## English

### Overview
A private S3 bucket for CM scripts (`scripts/cm/`) and future CI screenshots (`screenshots/`). There is no existing Lambda, and Amplify Gen 3 has no standalone functions. The Hono server running on `adapter-nodejs` is the backend compute, so it writes to S3 directly with the AWS SDK. Guests cannot choose a key or upload arbitrary bytes. With `S3_BUCKET_NAME` unset the feature is off and the app behaves as before.

### Owner steps
1. Create the bucket (a new AWS resource, so it needs approval).

   ```
   aws cloudformation deploy \
     --stack-name kiro-broadcast-studio-assets \
     --template-file infra/s3-assets-bucket.yml \
     --region ap-northeast-1 \
     --capabilities CAPABILITY_IAM
   ```
   `--capabilities CAPABILITY_IAM` is needed because the template contains an IAM managed policy (it is unnamed, so `CAPABILITY_NAMED_IAM` is not needed).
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
