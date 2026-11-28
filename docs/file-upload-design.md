# File upload design

The user selects a file through a labeled native input or drops it into a category. The client checks MIME metadata and a 5 MiB byte limit before sending a raw request body. The loopback server checks the supported PDF, PNG and JPEG signatures and verifies the reported MIME type and body size. Signature matching alone does not establish that a file is safe.

XMLHttpRequest supplies actual transport progress where the browser reports it. A server response completes the upload. Files can be replaced after successful upload, removed, retried after failure, or cancelled while in progress. Unmounting a category aborts its active request. The server discards uploaded bytes after inspection and returns a metadata ID. IDs expire after two hours and successful submission consumes them. Explicit removal or approved navigation away attempts immediate cleanup.

A production service would need authenticated upload ownership, content parsing and malware scanning, private object storage, retention policies, and controlled downloads. Draft records exclude file contents and metadata.
