from setuptools import find_packages, setup

setup(
    name="campus_helpdesk_ext",
    version="1.0.0",
    description="Transactional ticket workflow and history extension for CampusCare",
    author="CampusCare Project",
    packages=find_packages(),
    zip_safe=False,
    include_package_data=True,
)
