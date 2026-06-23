import json
import boto3
import time
from decimal import Decimal

s3 = boto3.client('s3', region_name='us-east-1')
dynamo = boto3.resource('dynamodb', region_name='us-west-2')
table = dynamo.Table('geopharma-package-inserts')

BUCKET = 'geopharma-data-bucket'
KEY = 'index.json'  # your sections_content.json

print("Downloading from S3... (3GB, this will take a few minutes)")
response = s3.get_object(Bucket=BUCKET, Key=KEY)
data = json.loads(response['Body'].read())

print(f"Loaded {len(data)} entries. Starting DynamoDB batch write...")

# data is expected to be a dict keyed by setId, or a list
items = data.items() if isinstance(data, dict) else enumerate(data)

count = 0
errors = 0

with table.batch_writer() as batch:
    for set_id, content in items:
        try:
            # DynamoDB can't store floats natively - convert if needed
            item = {
                'setId': str(set_id),
                'content': json.dumps(content)  # store as JSON string to avoid type issues
            }
            batch.put_item(Item=item)
            count += 1
            if count % 1000 == 0:
                print(f"  Written {count} items...")
        except Exception as e:
            errors += 1
            print(f"  Error on setId {set_id}: {e}")

print(f"\nDone. {count} items written, {errors} errors.")
