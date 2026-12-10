#!/bin/bash
# Runs once when the postgres container first initializes its data dir —
# creates one database per service (each service owns its own schema).
set -e
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "postgres" <<-EOSQL
  CREATE DATABASE auth_db;
  CREATE DATABASE crm_db;
  CREATE DATABASE social_db;
  CREATE DATABASE email_db;
  CREATE DATABASE messaging_db;
EOSQL
