$g = "C:\Program Files\Git\cmd\git.exe"
& $g add -A
& $g commit -m "docs: draft retros for four iterations with evidence" 2>&1 | Select-String -Pattern "changed" | Select-Object -Last 1
& $g push 2>&1 | Select-Object -Last 2
& $g status -sb | Select-Object -First 1
