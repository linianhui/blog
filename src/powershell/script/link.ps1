function Link-Soft() {
    param (
        [string] $VirtualPath,
        [string] $RealPath
    )
    Console-Debug "New-Item -ItemType SymbolicLink -Path $VirtualPath -Target $RealPath"
    New-Item -ItemType SymbolicLink -Path $VirtualPath -Target $RealPath
}

function Link-Reset-Home {
    param (
        [string] $Path
    )
    Link-Soft -VirtualPath "${ENV:USERPROFILE}\${Path}" -RealPath "${ENV:HOME_D}\${Path}"
}

function Link-Reset-Home-All {
    Link-Reset-Home -Path '.android'
    Link-Reset-Home -Path '.claude'
    Link-Reset-Home -Path '.copilot'
    Link-Reset-Home -Path '.dotnet'
    Link-Reset-Home -Path '.m2'
    Link-Reset-Home -Path '.npmrc'
    Link-Reset-Home -Path '.ssh'
    Link-Reset-Home -Path '.vscode'
    Link-Reset-Home -Path '.vscode-shared'
    Link-Reset-Home -Path '.nuget'
    Link-Reset-Home -Path '.bash_history'
    Link-Reset-Home -Path '.claude.json'
    Link-Reset-Home -Path '.gitconfig'
}