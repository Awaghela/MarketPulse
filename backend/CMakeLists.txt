
cmake_minimum_required(VERSION 3.15)
project(marketpulse_engine)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

find_package(CURL REQUIRED)

include(FetchContent)

FetchContent_Declare(
  nlohmann_json
  URL https://github.com/nlohmann/json/releases/download/v3.11.3/json.tar.xz
)
FetchContent_MakeAvailable(nlohmann_json)

add_executable(engine engine.cpp)
target_link_libraries(engine PRIVATE CURL::libcurl nlohmann_json::nlohmann_json)
