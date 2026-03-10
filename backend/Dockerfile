FROM public.ecr.aws/lambda/nodejs:20

# Copy package files
COPY package*.json ${LAMBDA_TASK_ROOT}/

# Install dependencies
RUN npm install --silent
RUN npm install serverless-http

# Copy all source code
COPY . ${LAMBDA_TASK_ROOT}/

# Lambda handler entry point
CMD ["lambda.handler"]
