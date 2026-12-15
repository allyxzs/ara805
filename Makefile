.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara805 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara805 demo

grafico:
	./bin/ara805 grafico assets/grafico.svg

serve:
	./bin/ara805 serve

assets:
	python3 tools/make_assets.py

check: test
	./bin/ara805 grafico /tmp/ara805-grafico-check.svg
	diff assets/grafico.svg /tmp/ara805-grafico-check.svg
	./bin/ara805 demo > /dev/null

clean:
	rm -rf node_modules dist
