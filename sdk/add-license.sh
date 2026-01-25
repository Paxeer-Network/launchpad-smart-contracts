#!/bin/bash

# Script to add GPL-3.0 license header to all SDK TypeScript files

LICENSE_HEADER='// Copyright (C) 2026 PaxLabs Inc. GNU General Public License v3.0

// This program is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.

// This program is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.

// You should have received a copy of the GNU General Public License
// along with this program.  If not, see <http://www.gnu.org/licenses/>.

'

# Find all .ts files in src directory
for file in $(find ./src -name "*.js" -type f); do
    # Check if file already has the license header
    if ! grep -q "Copyright (C) 2026 PaxLabs Inc" "$file"; then
        echo "Adding license to: $file"
        # Create temp file with license + original content
        echo "$LICENSE_HEADER" | cat - "$file" > temp && mv temp "$file"
    else
        echo "License already exists in: $file"
    fi
done

echo "Done! License headers added to all SDK files."
