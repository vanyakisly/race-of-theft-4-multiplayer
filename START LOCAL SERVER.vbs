Option Explicit
Dim shell, fso, folder
Set shell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
folder = fso.GetParentFolderName(WScript.ScriptFullName)
If Not fso.FileExists(fso.BuildPath(folder, "server.mjs")) Then
  MsgBox "server.mjs is missing. Extract the whole folder again.", vbCritical, "Block City Online"
  WScript.Quit 1
End If
shell.CurrentDirectory = folder
shell.Run "cmd /c start ""Block City Online"" node server.mjs", 1, False
WScript.Sleep 1200
shell.Run "http://127.0.0.1:4174", 1, False
