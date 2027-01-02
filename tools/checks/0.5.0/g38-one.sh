l=$(sed -n "${1}p" /tmp/g38-jobs.txt); n=${l%%|*}; cd /tmp/ssc-final38; zsh -c "${l#*|}" > /tmp/g38-out/$n.txt 2>&1; echo "$n exit $?" >> /tmp/g38-out/_exit.txt
