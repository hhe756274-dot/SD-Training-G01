$g = "C:\Program Files\Git\cmd\git.exe"
& $g add -A
& $g status --short
& $g commit -m "docs: add report outline mapped to template sections" 2>&1 | Select-String -Pattern "changed" | Select-Object -Last 1
& $g status -sb | Select-Object -First 1
