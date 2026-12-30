; Installeur Windows (Inno Setup 6). Fabriqué par .github/workflows/version.yml à chaque étiquette v*.
#ifndef Version
  #define Version "0.0"
#endif
#define Nom "Le Tilleul des trois jours"

[Setup]
AppId=LeTilleulDesTroisJours
AppName={#Nom}
AppVersion={#Version}
AppPublisher=Deve1ne
; Pour soi seul, sans droits d'administrateur.
PrivilegesRequired=lowest
DefaultDirName={autopf}\Le Tilleul
DisableProgramGroupPage=yes
DisableDirPage=yes
OutputDir=..\sortie
OutputBaseFilename=Installer-Le-Tilleul
SetupIconFile=tilleul.ico
UninstallDisplayIcon={app}\tilleul.ico
WizardStyle=modern

[Languages]
Name: "fr"; MessagesFile: "compiler:Languages\French.isl"

[InstallDelete]
Type: filesandordirs; Name: "{app}\js"
Type: filesandordirs; Name: "{app}\images"
Type: filesandordirs; Name: "{app}\musiques"

[Files]
Source: "..\index.html"; DestDir: "{app}"
Source: "..\js\*"; DestDir: "{app}\js"
Source: "..\images\*"; DestDir: "{app}\images"; Flags: recursesubdirs
Source: "..\musiques\*"; DestDir: "{app}\musiques"
Source: "tilleul.ico"; DestDir: "{app}"

; Le jeu est une page : le raccourci l'ouvre dans le navigateur habituel.
[Icons]
Name: "{autodesktop}\{#Nom}"; Filename: "{app}\index.html"; WorkingDir: "{app}"; IconFilename: "{app}\tilleul.ico"
Name: "{autoprograms}\{#Nom}"; Filename: "{app}\index.html"; WorkingDir: "{app}"; IconFilename: "{app}\tilleul.ico"

[Run]
Filename: "{app}\index.html"; Description: "Jouer maintenant"; Flags: postinstall nowait skipifsilent shellexec
