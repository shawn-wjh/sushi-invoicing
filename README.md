# Sushi Invoice App

A full-stack invoicing system designed for modern sushi restaurants, built as part of a university software engineering project. It streamlines order management, invoice generation, and supports real-time currency conversion via external APIs.

[View the app!](https://d3cbfn492lwt1f.cloudfront.net/)

## Features

- **Order Retrieval**: Automatically fetch order data from external systems.
- **Invoice Generation**: Generate neat, printable invoices from orders with a single click.
- **Currency Conversion**: Convert invoice totals using real-time exchange rates
- **LLM Integration**: Leverages a Large Language Model to generate natural-language invoice summaries and intelligent invoice explanations.
- **Deployed on AWS**: Currently hosted on AWS using a serverless architecture with CloudFront, Lambda, and DynamoDB.

## Tech Stack

**Frontend**
- React
- Axios for API calls
- Hosted on S3, served via CloudFront

**Backend**
- Node.js + Express
- Containerised with Docker, deployed on AWS Lambda
- DynamoDB for data storage
- RESTful API with OpenAPI spec

**Infrastructure**
- AWS CDK for infrastructure as code
- AWS Lambda (container image) for the backend
- Amazon S3 + CloudFront for the frontend
- Amazon DynamoDB for persistent storage
- **Serverless saves on costs!**

## Deployment

Infrastructure is managed with AWS CDK in the `infra/` directory.

```bash
cd infra
cdk bootstrap # run once only
cdk deploy
```

See `infra/` for full deployment instructions.

### Previous Deployment: Elastic Beanstalk

The original deployment used **AWS Elastic Beanstalk** with a GitLab CI/CD pipeline pushing to **AWS CodeCommit**. While this worked, it had significant cost and efficiency drawbacks:

- Elastic Beanstalk runs EC2 instances **24/7**, incurring compute costs even when the application has zero traffic
- This project has low, infrequent traffic — paying for idle servers was wasteful

### Current Deployment: Serverless (Lambda + CloudFront)

The infrastructure was migrated to a fully serverless architecture to eliminate idle costs:

| Component | Old | New |
|---|---|---|
| Backend | EC2 via Elastic Beanstalk | AWS Lambda (container image) |
| Frontend | Served from EC2 | S3 + CloudFront |
| Database | DynamoDB (unchanged) | DynamoDB (unchanged) |
| Cost model | Fixed hourly EC2 rate | Pay only per request |

With Lambda and CloudFront, the application costs **nothing when idle** and scales automatically with traffic. For a low-traffic project, this reduces monthly AWS costs to near zero.

## Team Contribution

This project was developed collaboratively as part of SENG2021 at the University of Sydney. My primary contributions include:
- Backend architecture and API development
- Frontend development
- Original AWS deployment pipeline (Elastic Beanstalk + GitLab CI)
- Migration to serverless infrastructure using AWS CDK
