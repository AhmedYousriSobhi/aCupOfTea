<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/programming/">Programming</a> / <a href="#/programming/software-skills-and-tools/">Software Skills &amp; Tools</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=programming/software-skills-and-tools/build-process">📍 Find in the palace</a></nav>

# The Library That Was Right There: Configuring a Build, and Why find_package Fails

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 6 min read · Updated 25 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/programming">programming</a></div>


> A library sits in `/opt/foo-1.2`, installed by the cluster admins yesterday. CMake says it cannot find it. Both statements are true, and the gap between them costs an afternoon.
>
> Lena, the solver and `Foo` are invented: a tiny fake package built for this page, so every CMake message below is real output from CMake 4.2.3 and GCC 15.2 on Ubuntu 26.04 (paths shortened).

---

## "CMake did not find one"

Lena's solver needs the `Foo` library, version 1.2. The admins installed it under `/opt/foo-1.2`. Her `CMakeLists.txt` asks for it the standard way:

```cmake
# look for package Foo, version 1.2 or compatible; stop if it is missing
find_package(Foo 1.2 REQUIRED)
```

```text
CMake Error at CMakeLists.txt:3 (find_package):
  By not providing "FindFoo.cmake" in CMAKE_MODULE_PATH this project has
  asked CMake to find a package configuration file provided by "Foo", but
  CMake did not find one.

  Could not find a package configuration file provided by "Foo" (requested
  version 1.2) with any of the following names:

    FooConfig.cmake
    foo-config.cmake

  Add the installation prefix of "Foo" to CMAKE_PREFIX_PATH or set "Foo_DIR"
  to a directory containing one of the above files.
```

The library is right there. `ls /opt/foo-1.2/lib/cmake/Foo` shows `FooConfig.cmake`. So why can't CMake see it?

The error already contains the answer, if you read it like a log. But first: what CMake is doing when it says this.

---

## Why configure a build at all

Configuring the build of an application or package on Linux matters for several reasons:

1. **Customization**: enable or disable features, optimize for particular hardware, integrate with other software.
2. **Performance**: compiler flags and options can make the application faster or leaner.
3. **Dependency management**: every required library is found and linked, so nothing fails at runtime.
4. **Security**: apply specific patches, enforce stricter policies, remove components you don't need.
5. **Compatibility**: match the operating system, library versions and hardware architecture.
6. **Automated deployment**: consistent, reproducible builds for CI/CD pipelines.
7. **Debugging and testing**: builds with debug symbols for effective debugging and testing.

The key steps, in order:

1. **Obtain the source**, usually from a repository like GitHub, or a tarball.
2. **Prepare the build environment**: compilers, build systems, dependencies.
3. **Configure the build options** with `./configure`, CMake or Meson.
4. **Compile** with `make` or another build command.
5. **Install** with `make install` or equivalent.
6. **Post-install configuration**: runtime settings, environment variables.

Common tools, which differ in design, usage and capabilities:

- **Autoconf and Automake**: generate `configure` scripts.
- **CMake**: a cross-platform tool for managing the build.
- **Meson**: a modern build system focused on speed and ease of use.
- **make**: build automation driven by Makefiles.

---

## How CMake thinks

CMake (from "Cross-Platform Make") is an open-source tool, created by Kitware in 2000, that manages a build independently of the compiler. It doesn't build anything itself: it **generates** native build files (Makefiles on Unix, Ninja files, or project files for IDEs like Visual Studio) from your `CMakeLists.txt`, the file where the build instructions live.

It works in phases:

![CMake in three phases. Configure: read CMakeLists.txt, resolve dependencies with find_package, and write the answers into CMakeCache.txt. Generate: write the native build files, Makefiles or Ninja, with include directories, libraries and compiler options. Build: make or ninja runs the compiler. A failed find_package stops everything at the first phase, before anything is compiled.](images/cmake-phases.svg)

*Configure, generate, build. `find_package` runs in the first phase, so a missing library stops everything before a single file compiles.*

1. **Configuration**: parse `CMakeLists.txt`, resolve dependencies, store the results as cache entries in **`CMakeCache.txt`**.
2. **Generation**: produce the native build files, with include directories, library dependencies and compile options.
3. **Build**: run the generated files with the build tool, such as `make`.

### A CMakeLists.txt

```cmake
# refuse to run on a CMake older than 3.10
cmake_minimum_required(VERSION 3.10)
# name the project
project(AdvancedProject)

# Set project version
# set a variable holding the major version
set(PROJECT_VERSION_MAJOR 1)
# and the minor version
set(PROJECT_VERSION_MINOR 0)

# Specify C++ standard
# compile the C++ code as C++17
set(CMAKE_CXX_STANDARD 17)
# fail instead of falling back to an older standard
set(CMAKE_CXX_STANDARD_REQUIRED True)

# Add executable
# build a program named AdvancedExecutable from main.cpp
add_executable(AdvancedExecutable main.cpp)

# Add include directories
# search the include folder for headers (PUBLIC: users of it too)
target_include_directories(AdvancedExecutable PUBLIC include)

# Link libraries
# find Boost 1.65 or newer, with its system library
find_package(Boost 1.65 REQUIRED COMPONENTS system)
# link the program against Boost system
target_link_libraries(AdvancedExecutable Boost::system)

# Add custom build step
# run the command below after the program is built;
# it copies config.cfg next to the executable
add_custom_command(TARGET AdvancedExecutable POST_BUILD
                COMMAND ${CMAKE_COMMAND} -E copy
                "${PROJECT_SOURCE_DIR}/config.cfg"
                $<TARGET_FILE_DIR:AdvancedExecutable>)
```

It sets the C++ standard, finds and links Boost, and adds a custom step that copies a config file next to the built program.

### Running it

Two ways, the same result. With a build folder you create yourself:

```sh
# make a folder for the generated files
mkdir build
# work inside it
cd build
cmake ..          # '..' is the SOURCE directory: the parent, where CMakeLists.txt lives
# compile with the Makefiles CMake generated
make
# copy the results to the install location
make install
```

Or without leaving the source folder:

```sh
cmake -S . -B build          # -S: source directory ('.'), -B: build directory, created if it doesn't exist
# build, using whichever tool the build folder was set up for
cmake --build build
# install the built files
cmake --install build
```

> [!NOTE]
> Earlier notes wrote the source flag as `-s .`. It is a capital `-S`.

### Watch what it really runs

`cmake --build build -v` prints every command the generated files run. From Lena's working build:

```text
/usr/bin/cc    -MD -MT CMakeFiles/solver.dir/main.c.o -MF CMakeFiles/solver.dir/main.c.o.d -o CMakeFiles/solver.dir/main.c.o -c .../main.c
[100%] Linking C executable solver
/usr/bin/cc -Wl,--dependency-file=CMakeFiles/solver.dir/link.d CMakeFiles/solver.dir/main.c.o -o solver
[100%] Built target solver
```

That is the whole "build system": a compiler line per file, and a link line. Every option you pass at configure time ends up in lines like these.

The parameters you can pass (install directories, compilers and flags, dependency paths, shared libraries) are in the [CMake cheat sheet](/programming/software-skills-and-tools/cmake-cheat-sheet.md).

---

## How find_package looks, and what the log says

`find_package()` locates an external dependency. It tries two kinds of file:

- a **Find module**, `Find<Package>.cmake`, shipped with CMake or your project and found on `CMAKE_MODULE_PATH`;
- a **package config file**, `<Package>Config.cmake` or `<package>-config.cmake`, installed **by the library itself**. Prefer this one over writing your own find module.

Where does it look for the config file? Ask it:

```bash
# same configure, but print where find_package looked for Foo
cmake -S . -B build --debug-find-pkg=Foo
```

The interesting part of the log, in order:

```text
CMake Debug Log at CMakeLists.txt:3 (find_package):
  find_package considered the following paths for FindFoo.cmake:
    /usr/share/cmake-4.2/Modules/FindFoo.cmake
  The internally managed CMAKE_FIND_PACKAGE_REDIRECTS_DIR.
  CMAKE_PREFIX_PATH variable [CMAKE_FIND_USE_CMAKE_PATH].
  Env variable Foo_DIR [CMAKE_FIND_USE_CMAKE_ENVIRONMENT_PATH].
  CMAKE_PREFIX_PATH env variable [CMAKE_FIND_USE_CMAKE_ENVIRONMENT_PATH].
  ...
    /usr/local
  ...
  find_package considered the following locations for Foo's Config module:
    .../build/CMakeFiles/pkgRedirects/FooConfig.cmake
    /home/lena/.local/FooConfig.cmake
    ...
```

![find_package searching for FooConfig.cmake. It tries the Find module first, then a list of places: the CMAKE_PREFIX_PATH variable and environment variable, Foo_DIR, the PATH entries, and system prefixes like /usr/local and /usr. /opt/foo-1.2 is on none of those lists, so the search fails though the file exists. Adding -DCMAKE_PREFIX_PATH=/opt/foo-1.2 puts it on the list, and CMake records the answer as Foo_DIR in CMakeCache.txt.](images/find-package-search.svg)

*CMake searches a list, not the disk. `/opt/foo-1.2` was never on the list.*

Two lines in that log are the whole story: CMake checked the `CMAKE_PREFIX_PATH` variable and the `CMAKE_PREFIX_PATH` **environment** variable, and both were empty. Everything after is system locations like `/usr/local`, and the user's own folders. `/opt/foo-1.2` is not a place CMake looks on its own.

---

## Back to the library that was right there

The error message had said it plainly: *"Add the installation prefix of "Foo" to CMAKE_PREFIX_PATH or set "Foo_DIR"."*

```bash
# -D sets a cache variable: also search under /opt/foo-1.2
cmake -S . -B build -DCMAKE_PREFIX_PATH=/opt/foo-1.2
```

```text
-- Configuring done (0.1s)
-- Generating done (0.0s)
-- Build files have been written to: .../build
```

And CMake wrote down what it found, so the next run doesn't search again:

```text
# show what CMake remembered for Foo_DIR in its cache file
$ grep Foo_DIR build/CMakeCache.txt
Foo_DIR:PATH=/opt/foo-1.2/lib/cmake/Foo
```

On a cluster the cleaner fix is often the environment: many site modules add their install prefix to the `CMAKE_PREFIX_PATH` environment variable when you load them, which is the fourth line of the debug log. `echo $CMAKE_PREFIX_PATH` after `module load` tells you whether yours does.

### The second message worth knowing: version mismatch

A week later the solver asked for `Foo 1.3`. Same prefix, different error:

```text
CMake Error at CMakeLists.txt:3 (find_package):
  Could not find a configuration file for package "Foo" that is compatible
  with requested version "1.3".

  The following configuration files were considered but not accepted:

    /opt/foo-1.2/lib/cmake/Foo/FooConfig.cmake, version: 1.2
      The version found is not compatible with the version requested.
```

This one is good news in disguise: CMake **found** the package and tells you exactly which file and which version it rejected. The fix is a newer install, or the version you really need in `find_package`. The eight usual `find_package` problems, with their fixes, are in the [cheat sheet](/programming/software-skills-and-tools/cmake-cheat-sheet.md).

---

## Cleaning a build, and one trap

Three ways, from gentle to total:

```sh
# run the clean target: delete built files
cmake --build build --target clean
# This removes the files generated during the build process but does not clear the entire build directory.
```

Tested: the compiled program and object files go; `CMakeCache.txt`, `CMakeFiles` and `Makefile` stay, so the next `cmake --build build` just compiles again.

```sh
# -E runs a portable command; here rm -rf build, delete the folder
cmake -E rm -rf build
# The -E rm command can be used to completely remove files or directories

# Recreate the build directory and configure the project
# configure again, creating build
cmake -S . -B build

# Build the project
# compile
cmake --build build
```

The third is a custom target in your `CMakeLists.txt` that empties the build folder:

```cmake
# define a target you can run by name, called clean-all
add_custom_target(clean-all
    COMMAND ${CMAKE_COMMAND} -E remove_directory ${CMAKE_BINARY_DIR}
    COMMAND ${CMAKE_COMMAND} -E make_directory ${CMAKE_BINARY_DIR}
    COMMENT "Cleaning all build files"
)
```

```sh
# run that target
cmake --build build --target clean-all
```

Know what it does before you use it. Tested with CMake 4.2.3:

```text
[100%] Cleaning all build files
sh: 0: getcwd() failed: No such file or directory
Built target clean-all
```

and the next build:

```text
Error: not a CMake build directory (missing CMakeCache.txt)
```

It deletes the folder it is running in, cache included, so it is really "delete and start over": you must run `cmake -S . -B build` again before building. If that is what you want, `cmake -E rm -rf build` says so more honestly.

---

## Never again...

- **Read a CMake error as a log.** It names the files it wanted and the variables you can set.
- **When a package "isn't found", ask where CMake looked:** `--debug-find-pkg=<Name>` (or `--debug-find` for all of them).
- **Point at the install prefix** with `-DCMAKE_PREFIX_PATH`, or check that your site module sets the environment variable.
- **Check `CMakeCache.txt`** for `<Name>_DIR`: it is CMake's memory of what it found, right or wrong.
- **`-O2` is a letter O.** `-02` is an error: `gcc: error: unrecognized command-line option '-02'`.
- **Use `--target clean` for a rebuild,** and a fresh folder for a fresh start.

**The reference:** parameters, tips, presets and the `find_package` checklist are in the [CMake cheat sheet](/programming/software-skills-and-tools/cmake-cheat-sheet.md).

---

## 📜 The Scroll (keep this)

```text
configure (CMakeLists.txt -> CMakeCache.txt) -> generate (Makefiles/Ninja) -> build (make/ninja)
cmake -S . -B build ; cmake --build build ; cmake --install build
cmake --build build -v           -> the real compiler and link lines
find_package: Find<Name>.cmake (module) or <Name>Config.cmake / <name>-config.cmake (config)
not found: --debug-find-pkg=<Name> ; fix: -DCMAKE_PREFIX_PATH=<prefix> or -D<Name>_DIR=<dir with Config>
"considered but not accepted ... version: X" = found, wrong version
grep <Name>_DIR build/CMakeCache.txt  -> what CMake remembered
clean: --target clean (keeps cache) ; cmake -E rm -rf build (everything)
-O2 not -02 ; -S not -s
```

## References

- [CMake: find_package (search procedure, config vs module mode)](https://cmake.org/cmake/help/latest/command/find_package.html)
- [cmake(1): `-S`, `-B`, `--debug-find-pkg`, `--build -v`](https://cmake.org/cmake/help/latest/manual/cmake.1.html)
- [CMAKE_PREFIX_PATH](https://cmake.org/cmake/help/latest/variable/CMAKE_PREFIX_PATH.html)
- [GCC: optimize options (`-O2`)](https://gcc.gnu.org/onlinedocs/gcc/Optimize-Options.html)

<!-- related-block -->
<div class="see-also">

**See also**

- [CMake Cheat Sheet: Parameters, Tips, Presets and find_package Fixes](/programming/software-skills-and-tools/cmake-cheat-sheet.md) — CMake at a glance: the common -D parameters, command-line tips, presets, and the eight usual find_package problems with their fixes.
- [The Compiler That Was Installed All Along: What module load Really Does](/fields/system-administration/first-week-on-a-cluster/environment-modules.md) — The admins say the new compiler is installed, the shell says it isn't, and both are right. What a module changes, why the last one loaded wins, and why a program can be found and still not start.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [CMake Cheat Sheet: Parameters, Tips, Presets and find_package Fixes](/programming/software-skills-and-tools/cmake-cheat-sheet.md) — CMake at a glance: the common -D parameters, command-line tips, presets, and the eight usual find_package problems with their fixes.

</div>
