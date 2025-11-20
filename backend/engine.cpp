
#include <iostream>
#include <thread>
#include <vector>
#include <random>
#include <chrono>
#include <curl/curl.h>
#include <nlohmann/json.hpp>

using json = nlohmann::json;

static const std::string SERVER_URL = "http://localhost:5000/api/tick";

struct SymbolState {
    std::string symbol;
    double price;
};

void send_tick_http(const json& tick) {
    CURL* curl = curl_easy_init();
    if (!curl) return;

    std::string tick_str = tick.dump();
    struct curl_slist* headers = nullptr;
    headers = curl_slist_append(headers, "Content-Type: application/json");

    curl_easy_setopt(curl, CURLOPT_URL, SERVER_URL.c_str());
    curl_easy_setopt(curl, CURLOPT_POST, 1L);
    curl_easy_setopt(curl, CURLOPT_HTTPHEADER, headers);
    curl_easy_setopt(curl, CURLOPT_POSTFIELDS, tick_str.c_str());
    curl_easy_setopt(curl, CURLOPT_POSTFIELDSIZE, tick_str.size());
    curl_easy_setopt(curl, CURLOPT_TIMEOUT_MS, 200L);

    CURLcode res = curl_easy_perform(curl);
    if (res != CURLE_OK) {
        std::cerr << "[WARN] curl_easy_perform() failed: "
                  << curl_easy_strerror(res) << std::endl;
    }

    curl_slist_free_all(headers);
    curl_easy_cleanup(curl);
}

void tick_thread(SymbolState state) {
    std::default_random_engine gen(
        static_cast<unsigned long>(
            std::chrono::high_resolution_clock::now().time_since_epoch().count()
        )
    );
    std::normal_distribution<double> step_dist(0.0, 0.05);

    while (true) {
        state.price += step_dist(gen);
        if (state.price < 1.0) state.price = 1.0;

        auto now = std::chrono::system_clock::now();
        auto ms = std::chrono::duration_cast<std::chrono::milliseconds>(
            now.time_since_epoch()
        ).count();

        json tick = {
            {"symbol", state.symbol},
            {"price",  state.price},
            {"timestamp", ms}
        };

        send_tick_http(tick);

        std::this_thread::sleep_for(std::chrono::milliseconds(50));
    }
}

int main() {
    std::cout << "[MarketPulse Engine] Starting tick generator..." << std::endl;
    curl_global_init(CURL_GLOBAL_ALL);

    std::vector<SymbolState> symbols = {
        {"AAPL", 172.35},
        {"MSFT", 408.12},
        {"META", 512.77}
    };

    std::vector<std::thread> threads;
    threads.reserve(symbols.size());
    for (auto &s : symbols) {
        threads.emplace_back(std::thread(tick_thread, s));
    }

    for (auto &t : threads) {
        t.join();
    }

    curl_global_cleanup();
    return 0;
}
