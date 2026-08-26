const fs = require('fs');
const path = require('path');

// Directories to ignore during scanning
const IGNORE_DIRS = new Set([
    'node_modules',
    '.git',
    'dist',
    'build',
    'venv',
    '.env',
    'static',
    'public',
    'coverage',
    '.gemini',
    '.agents',
    'scratch'
]);

// File extensions to parse
const PARSE_EXTENSIONS = new Set(['.js', '.jsx', '.ts', '.tsx', '.py']);

// Main execution function
function main() {
    const targetDir = process.argv[2] ? path.resolve(process.argv[2]) : process.cwd();
    console.log(`🔍 Scanning codebase: ${targetDir}`);

    if (!fs.existsSync(targetDir)) {
        console.error(`❌ Directory does not exist: ${targetDir}`);
        process.exit(1);
    }

    const files = [];
    scanDirectory(targetDir, targetDir, files);
    console.log(`📄 Found ${files.length} code files to parse.`);

    const graph = parseCodebase(targetDir, files);
    
    const outputPath = path.join(targetDir, 'graph_data.json');
    fs.writeFileSync(outputPath, JSON.stringify(graph, null, 2), 'utf-8');
    console.log(`✅ Dependency graph saved successfully to: ${outputPath}`);
    console.log(`📈 Graph stats: ${graph.nodes.length} nodes, ${graph.links.length} connections.`);
}

// Recursively scan directory for files
function scanDirectory(baseDir, currentDir, fileList) {
    const items = fs.readdirSync(currentDir);

    for (const item of items) {
        const fullPath = path.join(currentDir, item);
        const relPath = path.relative(baseDir, fullPath).replace(/\\/g, '/');

        // Check if directory should be ignored
        if (IGNORE_DIRS.has(item) || item.startsWith('.')) {
            continue;
        }

        const stat = fs.statSync(fullPath);
        if (stat.isDirectory()) {
            scanDirectory(baseDir, fullPath, fileList);
        } else {
            const ext = path.extname(item);
            if (PARSE_EXTENSIONS.has(ext)) {
                fileList.push({
                    name: item,
                    relPath: relPath,
                    fullPath: fullPath,
                    ext: ext
                });
            }
        }
    }
}

// Parse codebase files and build nodes and links
function parseCodebase(baseDir, files) {
    const nodesMap = new Map();
    const links = [];
    const localFilesSet = new Set(files.map(f => f.relPath));

    // Initialize local nodes
    for (const file of files) {
        const type = classifyFileType(file.relPath);
        nodesMap.set(file.relPath, {
            id: file.relPath,
            name: file.name,
            type: type,
            path: file.relPath,
            size: 1, // Default size, will update based on degree
            isExternal: false
        });
    }

    // JS/TS Regexes
    const jsImportRegex = /import\s+(?:[\w*\s{},]*\s+from\s+)?['"](.*?)['"]/g;
    const jsRequireRegex = /(?:const|let|var)\s+[\w\s{},]*\s*=\s*require\(\s*['"](.*?)['"]\s*\)/g;
    const jsDynamicImportRegex = /import\(\s*['"](.*?)['"]\s*\)/g;

    // Python Regexes
    const pyImportRegex = /^import\s+([a-zA-Z0-9_\.,\s]+)/gm;
    const pyFromImportRegex = /^from\s+([a-zA-Z0-9_\.]+)\s+import/gm;

    for (const file of files) {
        const content = fs.readFileSync(file.fullPath, 'utf-8');
        const fileDir = path.dirname(file.relPath).replace(/\\/g, '/');
        const imports = new Set();

        if (file.ext === '.py') {
            // Parse Python Imports
            let match;
            pyImportRegex.lastIndex = 0;
            while ((match = pyImportRegex.exec(content)) !== null) {
                const modules = match[1].split(',').map(m => m.trim());
                modules.forEach(m => imports.add({ raw: m, type: 'python' }));
            }

            pyFromImportRegex.lastIndex = 0;
            while ((match = pyFromImportRegex.exec(content)) !== null) {
                imports.add({ raw: match[1], type: 'python' });
            }
        } else {
            // Parse JS/TS Imports
            let match;
            jsImportRegex.lastIndex = 0;
            while ((match = jsImportRegex.exec(content)) !== null) {
                imports.add({ raw: match[1], type: 'js' });
            }

            jsRequireRegex.lastIndex = 0;
            while ((match = jsRequireRegex.exec(content)) !== null) {
                imports.add({ raw: match[1], type: 'js' });
            }

            jsDynamicImportRegex.lastIndex = 0;
            while ((match = jsDynamicImportRegex.exec(content)) !== null) {
                imports.add({ raw: match[1], type: 'js' });
            }
        }

        // Process discovered imports
        for (const imp of imports) {
            let targetId = null;

            if (imp.type === 'js') {
                if (imp.raw.startsWith('.') || imp.raw.startsWith('/')) {
                    // Resolve relative import path
                    targetId = resolveRelativeImport(fileDir, imp.raw, localFilesSet);
                } else {
                    // External dependency
                    targetId = imp.raw.split('/')[0]; // Extract top-level package name
                    if (!nodesMap.has(targetId)) {
                        nodesMap.set(targetId, {
                            id: targetId,
                            name: targetId,
                            type: 'External Library',
                            path: `npm:${targetId}`,
                            size: 1,
                            isExternal: true
                        });
                    }
                }
            } else if (imp.type === 'python') {
                // Python imports
                if (imp.raw.startsWith('.')) {
                    // Relative Python import
                    targetId = resolveRelativePythonImport(fileDir, imp.raw, localFilesSet);
                } else {
                    // Standard library or external package
                    const pkgName = imp.raw.split('.')[0];
                    targetId = pkgName;
                    if (!nodesMap.has(targetId)) {
                        nodesMap.set(targetId, {
                            id: targetId,
                            name: targetId,
                            type: 'External Library',
                            path: `pip:${targetId}`,
                            size: 1,
                            isExternal: true
                        });
                    }
                }
            }

            if (targetId && targetId !== file.relPath) {
                links.push({
                    source: file.relPath,
                    target: targetId,
                    relationship_type: file.ext === '.py' ? 'python-import' : 'javascript-import'
                });
            }
        }
    }

    // Calculate node sizes based on connection density (degree)
    const degreeMap = new Map();
    for (const node of nodesMap.keys()) {
        degreeMap.set(node, 0);
    }
    for (const link of links) {
        degreeMap.set(link.source, (degreeMap.get(link.source) || 0) + 1);
        degreeMap.set(link.target, (degreeMap.get(link.target) || 0) + 1);
    }

    const nodes = Array.from(nodesMap.values()).map(node => {
        const degree = degreeMap.get(node.id) || 0;
        node.size = 10 + Math.min(degree * 2, 40); // Scaled visual node size
        return node;
    });

    return { nodes, links };
}

// Resolve JS relative import path using common patterns
function resolveRelativeImport(currentDir, rawImport, localFilesSet) {
    const resolvedPath = path.posix.clean(path.posix.join(currentDir, rawImport));

    const candidates = [
        resolvedPath,
        `${resolvedPath}.js`,
        `${resolvedPath}.ts`,
        `${resolvedPath}.jsx`,
        `${resolvedPath}.tsx`,
        `${resolvedPath}/index.js`,
        `${resolvedPath}/index.ts`
    ];

    for (const candidate of candidates) {
        if (localFilesSet.has(candidate)) {
            return candidate;
        }
    }

    return null;
}

// Resolve Python relative import path
function resolveRelativePythonImport(currentDir, rawImport, localFilesSet) {
    // Convert import statement dots (e.g. ..utils.helper) into paths
    let cleanImport = rawImport;
    let leadingDots = 0;
    while (cleanImport.startsWith('.')) {
        leadingDots++;
        cleanImport = cleanImport.substring(1);
    }

    const parts = cleanImport.split('.');
    let targetDir = currentDir;
    // Go up directory levels based on leading dots (1 dot = current dir, 2 dots = parent, etc.)
    for (let i = 1; i < leadingDots; i++) {
        targetDir = path.posix.dirname(targetDir);
    }

    const resolvedPath = path.posix.clean(path.posix.join(targetDir, ...parts));
    const candidates = [
        `${resolvedPath}.py`,
        `${resolvedPath}/__init__.py`
    ];

    for (const candidate of candidates) {
        if (localFilesSet.has(candidate)) {
            return candidate;
        }
    }

    return null;
}

// Classify codebase files into categories based on path or name structure
function classifyFileType(relPath) {
    const lower = relPath.toLowerCase();

    if (lower.includes('area/')) return 'World Area';
    if (lower.includes('areas/')) return 'World Area';
    if (lower.includes('model/') || lower.includes('models/')) return '3D Model / Asset';
    if (lower.includes('inputs/') || lower.includes('input/')) return 'Input Control';
    if (lower.includes('ui/')) return 'User Interface';
    if (lower.includes('utils/') || lower.includes('util/')) return 'Utility';
    if (lower.includes('data/') || lower.includes('config/')) return 'Data / Config';
    
    // Default categorizations based on file location
    const parts = relPath.split('/');
    if (parts.length > 2) {
        return parts[parts.length - 2]; // Sub-folder name
    }

    return 'Core / Engine';
}

// Helper to resolve clean POSIX paths (handling .. and .)
path.posix.clean = function(pathStr) {
    const parts = pathStr.split('/');
    const stack = [];
    for (const part of parts) {
        if (part === '.' || part === '') continue;
        if (part === '..') {
            if (stack.length > 0) stack.pop();
        } else {
            stack.push(part);
        }
    }
    return stack.join('/');
};

// Start script
main();
