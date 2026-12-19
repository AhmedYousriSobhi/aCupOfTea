<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/programming/">Programming</a> / <a href="#/programming/software-skills-and-tools/">Software Skills &amp; Tools</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=programming/software-skills-and-tools/cmake-cheat-sheet">📍 Find in the palace</a></nav>

# CMake Cheat Sheet: Parameters, Tips, Presets and find_package Fixes

<!-- related-block -->
<div class="reading-time">Intermediate · Reference · 3 min read · Updated 17 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/programming">programming</a></div>


> The lookup companion of [The Library That Was Right There](/programming/software-skills-and-tools/build-process.md), which explains how CMake works and how to read its logs.

## Common parameters

Pass them at configure time: `cmake -S . -B build -D<NAME>=<value>`.

**Installation and output directories**

```sh
-DCMAKE_INSTALL_PREFIX=/path/to/install/directory
# Specifies the installation directory

-DCMAKE_RUNTIME_OUTPUT_DIRECTORY=/path/to/bin
# Specifies the directory where runtime files (executables) will be placed.

-DCMAKE_LIBRARY_OUTPUT_DIRECTORY=/path/to/lib
# Specifies the directory where library files will be placed.

-DCMAKE_ARCHIVE_OUTPUT_DIRECTORY=/path/to/lib
# Specifies the directory where archive files (static libraries) will be placed.
```

**Compilers and flags**

```sh
-DCMAKE_BUILD_TYPE=Release
# Specifies the build type (e.g, Debug, Release, RelWithDebInfo, MinSizeRel).

-DCMAKE_C_COMPILER=gcc
-DCMAKE_CXX_COMPILER=g++
-DCMAKE_Fortran_COMPILER=gfortran
# Specifies the C, C++, Fortran compilers.

-DCMAKE_C_FLAGS="-Wall -O2"
-DCMAKE_CXX_FLAGS="-Wall -O2"
-DCMAKE_Fortran_FLAGS="-Wall -O2"
# Specifies the Additional compiler flags for C, C++, Fortran files.
```

> [!NOTE]
> Earlier notes wrote these flags as `-02` (zero two). GCC rejects that: `gcc: error: unrecognized command-line option '-02'`. The optimisation flag is the letter O: `-O2`.

**Dependencies**

```sh
-DCMAKE_PREFIX_PATH=/path/to/dependencies
# Lists of directories specifying where to search for dependencies.

-DCMAKE_FIND_ROOT_PATH=/path/to/root
# Specifies one or more directories to be prepended to all other search directories.

-DCMAKE_TOOLCHAIN_FILE=/path/to/toolchain.cmake
# Specifies the path to a toolchain file to use for cross-compilation.
```

**Other useful switches**

```sh
-DBUILD_SHARED_LIBS=ON
# Controls whether shared libraries are build [ON, OFF].

-DCMAKE_INSTALL_MESSAGE=ALWAYS
# Specifies the install message level [ALWAYS, LAZY, NEVER]

-DCMAKE_EXPORT_COMPILE_COMMANDS=ON
# Generates a compile_commands.json file. [ON, OFF]
```

## Command-line tips

| Tip | Why | Command |
|---|---|---|
| Out-of-source builds | Keep the source directory clean | `cmake -S . -B build` |
| Parallel builds | Use every CPU core | `cmake --build build --parallel $(nproc)` |
| Reconfigure fresh | Fresh cache values (CMake 3.24+) | `cmake -S . -B build -DCMAKE_BUILD_TYPE=Release --fresh` |
| Ninja | A small build system focused on speed | `cmake -S . -B build -G Ninja` then `cmake --build build` |
| Build and install in one step | The `install` target | `cmake --build build --target install` |
| Environment variables | Pick compilers without `-D` | `CXX=g++ CC=gcc cmake -S . -B build` |
| Clear the cache only | Keep the build folder, drop cached answers | `rm build/CMakeCache.txt` then `cmake -S . -B build` |
| Custom targets | Run one target by name | `cmake --build build --target my_custom_target` |
| Install one component | Projects with several install components | `cmake --install build --component MyComponent` |
| Test and package | CTest and CPack | `cmake --build build --target test` and `cmake --build build --target package` |
| See the real commands | Every compiler and link line | `cmake --build build -v` |
| See where find_package looked | The search log | `cmake -S . -B build --debug-find-pkg=<Name>` |

## Presets

Define build configurations once in `CMakePresets.json`:

```json
{
  "version": 3,
  "cmakeMinimumRequired": {
    "major": 3,
    "minor": 19,
    "patch": 0
  },
  "configurePresets": [
    {
      "name": "default",
      "hidden": true,
      "generator": "Ninja",
      "binaryDir": "${sourceDir}/build",
      "cacheVariables": {
        "CMAKE_EXPORT_COMPILE_COMMANDS": "YES"
      }
    },
    {
      "name": "release",
      "inherits": "default",
      "description": "Release build",
      "cacheVariables": {
        "CMAKE_BUILD_TYPE": "Release"
      }
    }
  ]
}
```

Then:

```sh
# configure using the preset named release from the presets file
cmake --preset release
```

## find_package problems and fixes

Prefer the package config file a library installs (`<Package>Config.cmake` or `<package>-config.cmake`) over writing your own find module. When `find_package` fails:

| # | Problem | Fix |
|---|---|---|
| 1 | **Package not found**: CMake cannot locate it | Make sure it is installed, then point CMake at it: `cmake -DCMAKE_PREFIX_PATH=/path/to/package ..` (or `CMAKE_MODULE_PATH` for a find module) |
| 2 | **Version mismatch**: the requested version isn't found | Check the installed version and request that: `find_package(PackageName 1.2 REQUIRED)` |
| 3 | **Wrong or outdated `Find<Package>.cmake`** | Use the library's own config file, or ship your own module: `set(CMAKE_MODULE_PATH "${CMAKE_CURRENT_SOURCE_DIR}/cmake")` then `find_package(PackageName REQUIRED)` |
| 4 | **Missing dependencies** of the package | Install them and list their prefixes: `cmake -DCMAKE_PREFIX_PATH="/path/to/dependency1;/path/to/dependency2" ..` |
| 5 | **Config file in an unexpected place** | `cmake -DCMAKE_PREFIX_PATH="/path/to/package" ..` |
| 6 | **Case sensitivity** on Linux file systems | Match the name exactly as the package spells it: `find_package(PackageName REQUIRED)` |
| 7 | **Options misused** (`REQUIRED`, `QUIET`, `COMPONENTS`) | `find_package(PackageName REQUIRED COMPONENTS component1 component2)` |
| 8 | **Custom install locations** | Use the environment: `export CMAKE_PREFIX_PATH=/custom/path/to/package` then `cmake ..` |

What the two most common ones look like, from a real run (CMake 4.2.3):

```text
Could not find a package configuration file provided by "Foo" (requested
version 1.2) with any of the following names:
    FooConfig.cmake
    foo-config.cmake
```

```text
Could not find a configuration file for package "Foo" that is compatible
with requested version "1.3".
  The following configuration files were considered but not accepted:
    /opt/foo-1.2/lib/cmake/Foo/FooConfig.cmake, version: 1.2
```

The first means "not on my search list" (fix 1, 5 or 8); the second means "found, wrong version" (fix 2).

**Why it works:** [The Library That Was Right There](/programming/software-skills-and-tools/build-process.md).

<!-- related-block -->
<div class="see-also">

**See also**

- [The Library That Was Right There: Configuring a Build, and Why find_package Fails](/programming/software-skills-and-tools/build-process.md) — Why and how to configure the build of a Linux package, how CMake works in phases, why find_package fails and how to read its search log, and how to clean a build safely.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [The Library That Was Right There: Configuring a Build, and Why find_package Fails](/programming/software-skills-and-tools/build-process.md) — Why and how to configure the build of a Linux package, how CMake works in phases, why find_package fails and how to read its search log, and how to clean a build safely.

</div>
