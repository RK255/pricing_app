#!/bin/bash
cd /mnt/fast_raid/server_projects/Geo/graph_workshop/scripts/production/pricing/frontend
streamlit run pricing_dashboard.py --server.port 8501 --server.headless true
