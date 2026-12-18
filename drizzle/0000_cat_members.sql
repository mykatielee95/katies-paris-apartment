CREATE TABLE cat_members (
  visitor TEXT NOT NULL,
  mode TEXT NOT NULL,
  customer TEXT NOT NULL UNIQUE,
  PRIMARY KEY (visitor, mode)
);
