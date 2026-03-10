import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as s3deploy from 'aws-cdk-lib/aws-s3-deployment';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as path from 'path';

export class InfraStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // ─── DynamoDB Tables ────────────────────────────────────────────────────

    const usersTable = new dynamodb.Table(this, 'UsersTable', {
      tableName: 'users',
      partitionKey: { name: 'UserID', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    const invoicesTable = new dynamodb.Table(this, 'InvoicesTable', {
      tableName: 'invoices',
      partitionKey: { name: 'InvoiceID', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'UserID', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    // ─── Backend Lambda (container image) ───────────────────────────────────

    const backendFn = new lambda.DockerImageFunction(this, 'BackendFunction', {
      code: lambda.DockerImageCode.fromImageAsset(
        path.join(__dirname, '../../backend')
      ),
      architecture: lambda.Architecture.X86_64,
      memorySize: 256,
      timeout: cdk.Duration.seconds(30),
      environment: {
        NODE_ENV: 'production',
        // AWS_REGION and AWS credentials are injected automatically by Lambda
        // via the execution role — do not set them here
        DYNAMODB_USERS_TABLE: usersTable.tableName,
        DYNAMODB_INVOICES_TABLE: invoicesTable.tableName,
        JWT_SECRET: process.env.JWT_SECRET ?? '',
        JWT_EXPIRE: '24h',
        API_VERSION: 'v1',
        CORS_ORIGIN: process.env.CORS_ORIGIN ?? '*',
        UPLOAD_DIR: '/tmp/uploads',
        MAX_FILE_SIZE: '5242880',
        OPENAI_API_KEY: process.env.OPENAI_API_KEY ?? '',
      },
    });

    usersTable.grantReadWriteData(backendFn);
    invoicesTable.grantReadWriteData(backendFn);

    const fnUrl = backendFn.addFunctionUrl({
      authType: lambda.FunctionUrlAuthType.NONE,
    });

    // ─── S3 Bucket (frontend) ────────────────────────────────────────────────

    const siteBucket = new s3.Bucket(this, 'FrontendBucket', {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    // ─── CloudFront Distribution ─────────────────────────────────────────────

    const distribution = new cloudfront.Distribution(this, 'FrontendDistribution', {
      defaultBehavior: {
        origin: origins.S3BucketOrigin.withOriginAccessControl(siteBucket),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
      },
      defaultRootObject: 'index.html',
      // Redirect 403/404 back to index.html so React Router handles routing
      errorResponses: [
        {
          httpStatus: 403,
          responseHttpStatus: 200,
          responsePagePath: '/index.html',
        },
        {
          httpStatus: 404,
          responseHttpStatus: 200,
          responsePagePath: '/index.html',
        },
      ],
      priceClass: cloudfront.PriceClass.PRICE_CLASS_ALL,
    });

    // ─── Deploy frontend build to S3 ─────────────────────────────────────────
    // Run `npm run build` in frontend/ before deploying

    new s3deploy.BucketDeployment(this, 'FrontendDeployment', {
      sources: [s3deploy.Source.asset(path.join(__dirname, '../../frontend/build'))],
      destinationBucket: siteBucket,
      distribution,
      distributionPaths: ['/*'], // invalidate CloudFront cache on deploy
    });

    // ─── Outputs ─────────────────────────────────────────────────────────────

    new cdk.CfnOutput(this, 'BackendUrl', {
      value: fnUrl.url,
      description: 'Lambda Function URL — set as REACT_APP_API_URL when building frontend',
    });

    new cdk.CfnOutput(this, 'FrontendUrl', {
      value: `https://${distribution.distributionDomainName}`,
      description: 'CloudFront URL — set as ALLOWED_ORIGINS when deploying backend',
    });
  }
}
